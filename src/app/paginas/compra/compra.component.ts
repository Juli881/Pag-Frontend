import { Component, OnInit } from '@angular/core';
import { CarritoService } from '../../servicios/carrito.service';
import { CompraService } from '../../servicios/compra.service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../servicios/product.service';

@Component({
  selector: 'app-compra',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './compra.component.html',
  styleUrls: ['./compra.component.css']
})
export class CompraComponent implements OnInit {

  // Lista de productos presentes en el carrito al momento de finalizar la compra.
  productos: any[] = [];

  // Productos del catálogo para conocer el tipo (guitarra, amplificador, vinilo)
  productosCatalogo: any[] = [];

  // Datos adicionales que el usuario debe completar (pueden usarse más adelante en el futuro).
  datos = { direccion: '', telefono: '' };

  // Valores monetarios usados durante el resumen de compra.
  subtotal = 0;
  envio = 7500; // Costo de envío (coherente con carrito).
  total = 0;

  // Descuento aplicado por la promo 2x1 en vinilos
  descuentoVinilos = 0;

  // Mensajes informativos para el usuario (éxito o error).
  mensaje = '';

  // Indica si se está procesando la compra para evitar doble envío.
  cargando = false;

  constructor(
    // Servicio que administra los datos del carrito (observable reactivo carrito$).
    private carritoService: CarritoService,

    // Servicio encargado de comunicarse con el backend para registrar la compra.
    private compraService: CompraService,

    // Router para navegar hacia el ticket luego de realizar la compra.
    private router: Router,

    // Servicio de productos para poder conocer el tipo de cada producto
    private productService: ProductService
  ) {}

  // Se ejecuta al iniciar el componente.
  ngOnInit(): void {
    // Cargamos el catálogo de productos para conocer el tipo de cada uno.
    this.cargarProductosCatalogo();

    // Se suscribe al carrito en tiempo real:
    // si se modifica el carrito en cualquier parte de la app,
    // este componente vuelve a calcular los totales.
    this.carritoService.carrito$.subscribe(items => {
      this.productos = items;
      this.calcularTotales();
    });
  }

  private cargarProductosCatalogo(): void {
    this.productService.obtenerProductos().subscribe({
      next: (res) => {
        this.productosCatalogo = res || [];
        if (this.productos.length > 0) {
          this.calcularTotales();
        }
      },
      error: (err) => {
        console.error('Error cargando productos para compra:', err);
        this.productosCatalogo = [];
      }
    });
  }

  // Calcula subtotal, envío y total final.
  calcularTotales() {

    // Toma cada producto y multiplica precio_unitario * cantidad.
    const base = this.productos.reduce((acc, p) => {
      const precio = Number(p.precio_unitario) || 0;
      const cantidad = Number(p.cantidad) || 1;
      return acc + (precio * cantidad);
    }, 0);

    // Aplicamos el mismo descuento 2x1 en vinilos que en el carrito.
    this.descuentoVinilos = this.calcularDescuentoVinilos(base);

    // Subtotal después de descuento en vinilos.
    this.subtotal = base - this.descuentoVinilos;

    // Total = subtotal con descuento + envío (una sola vez).
    this.total = Number(this.subtotal) + Number(this.envio);
  }

  // Calcula el descuento 2x1 solo sobre productos de tipo "vinilo".
  private calcularDescuentoVinilos(base: number): number {
    console.log('=== DEBUG COMPRA: Calculando descuento vinilos ===');
    console.log('Productos catálogo disponibles:', this.productosCatalogo);
    console.log('Carrito actual:', this.productos);
    
    if (!this.productosCatalogo || this.productosCatalogo.length === 0) {
      console.log('No hay productos catálogo cargados, descuento = 0');
      return 0;
    }

    const preciosVinilos: number[] = [];

    this.productos.forEach((item) => {
      console.log('Procesando item del carrito:', item);
      const prod = this.productosCatalogo.find(p => p.id === item.id_producto);
      console.log('Producto encontrado para id', item.id_producto, ':', prod);
      
      // Verificar si es vinilo con comparación insensible a mayúsculas/minúsculas
      if (prod && prod.tipo && prod.tipo.toLowerCase().trim() === 'vinilo') {
        console.log('ES VINILO - Agregando a descuento');
        const precioUnit = Number(item.precio_unitario) || 0;
        const cantidad = Number(item.cantidad) || 1;

        for (let i = 0; i < cantidad; i++) {
          preciosVinilos.push(precioUnit);
        }
      } else {
        console.log('No es vinilo o no se encontró producto. Tipo:', prod?.tipo);
      }
    });

    console.log('Precios de vinilos recolectados:', preciosVinilos);

    if (preciosVinilos.length < 2) {
      console.log('Menos de 2 vinilos, descuento = 0');
      return 0;
    }

    preciosVinilos.sort((a, b) => a - b);
    const unidadesGratis = Math.floor(preciosVinilos.length / 2);

    console.log('Total unidades vinilo:', preciosVinilos.length);
    console.log('Unidades gratis:', unidadesGratis);

    let descuento = 0;
    for (let i = 0; i < unidadesGratis; i++) {
      descuento += preciosVinilos[i];
    }

    console.log('Descuento calculado:', descuento);
    console.log('=== FIN DEBUG COMPRA ===');
    
    return descuento;
  }

  // Ejecuta la operación principal: finalizar la compra.
  finalizarCompra() {

    // Verifica que haya productos en el carrito.
    if (this.productos.length === 0) {
      this.mensaje = 'El carrito está vacío';
      return;
    }

    // Preparar detalles_compra desde el carrito
    const detalles_compra = this.productos.map(item => ({
      id_producto: item.id_producto,
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      subtotal: item.subtotal
    }));

    // Datos adicionales del comprador + detalles
    const data = {
      direccion: this.datos.direccion,
      telefono: this.datos.telefono,
      detalles_compra: detalles_compra,
      total: this.total
    };

    // Marca estado de carga para bloquear UI si fuera necesario.
    this.cargando = true;

    // Llama al backend para crear la compra, generar ticket y vaciar el carrito.
    this.compraService.finalizarCompra(data).subscribe({
      next: res => {

        // Mensaje informativo.
        this.mensaje = 'Compra realizada con éxito';

        // Vaciar carrito localmente y en backend.
        this.carritoService.vaciarCarrito().subscribe();

        // Navegar al ticket luego de 1 segundo (simula efecto visual).
        setTimeout(() => {
          this.router.navigate(['/ticket', res.id_compra]);
        }, 1000);
      },

      // Si hubo error en el proceso:
      error: err => {
        console.error(err);
        this.mensaje = 'Error al procesar compra.';
        this.cargando = false;
      }

    });
 

  }
}
