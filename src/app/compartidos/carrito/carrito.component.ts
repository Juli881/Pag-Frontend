import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CarritoService } from '../../servicios/carrito.service';
import { ProductService } from '../../servicios/product.service';

@Component({
  selector: 'app-carrito',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './carrito.component.html',
  styleUrls: ['./carrito.component.css']
})
export class CarritoComponent implements OnInit {

  // Arreglo donde se almacenan los productos del carrito recibidos desde el backend.
  carrito: any[] = [];

  // Costo fijo de envío (puede parametrizarse más adelante).
  envio: number = 7500;

  // Total acumulado del carrito (se recalcula cada vez que cambian los items).
  total: number = 0;

  // Subtotal sin descuentos y descuento aplicado a vinilos (2x1)
  totalSinDescuento: number = 0;
  descuentoVinilos: number = 0;

  // Lista de productos para poder conocer el tipo (guitarra, amplificador, vinilo)
  productos: any[] = [];

  constructor(
    // Servicio que maneja todas las peticiones relacionadas al carrito.
    public carritoService: CarritoService,

    // Router para navegar a la pantalla de compra.
    private router: Router,

    // Servicio de productos para conocer el tipo de cada id_producto
    private productService: ProductService
  ) {}

  // Método del ciclo de vida de Angular, se ejecuta al inicializar el componente.
  ngOnInit(): void {
    // Cargamos primero los productos para poder conocer el tipo de cada uno.
    this.cargarProductos();
  }

  private cargarProductos(): void {
    this.productService.obtenerProductos().subscribe({
      next: (res) => {
        this.productos = res || [];
        console.log('Productos cargados:', this.productos);
        // Una vez que tenemos productos, cargamos el carrito
        this.cargarCarrito();
      },
      error: (err) => {
        console.error('Error cargando productos para carrito:', err);
        this.productos = [];
        // Si hay error cargando productos, igual cargamos el carrito
        this.cargarCarrito();
      }
    });
  }

  // Solicita los ítems del carrito al backend y los actualiza en el componente.
  cargarCarrito(): void {
    this.carritoService.obtenerCarrito().subscribe({
      next: (items: any[]) => {
        // En caso de respuesta válida, guardamos los ítems o un array vacío.
        this.carrito = items || [];
        console.log('Carrito desde API:', this.carrito);

        // Recalculamos el total del carrito.
        this.calcularTotal();
      },
      error: () => {
        // Si hubo un error, mostramos carrito vacío y total 0.
        this.carrito = [];
        this.total = 0;
      }
    });
  }

  // Calcula el total sumando los subtotales de todos los productos.
  calcularTotal(): void {
    const base = this.carrito.reduce(
      (sum, item) => sum + Number(item.subtotal),
      0
    );

    this.totalSinDescuento = base;
    this.descuentoVinilos = this.calcularDescuentoVinilos();
    this.total = base - this.descuentoVinilos;
  }

  // Calcula el descuento 2x1 solo sobre productos de tipo "vinilo".
  private calcularDescuentoVinilos(): number {
    console.log('=== DEBUG: Calculando descuento vinilos ===');
    console.log('Productos disponibles:', this.productos);
    console.log('Carrito actual:', this.carrito);
    
    // Si aún no tenemos la lista de productos, no aplicamos descuento.
    if (!this.productos || this.productos.length === 0) {
      console.log('No hay productos cargados, descuento = 0');
      return 0;
    }

    // Recolectar precios unitarios de todos los vinilos según su cantidad.
    const preciosVinilos: number[] = [];

    this.carrito.forEach((item) => {
      console.log('Procesando item del carrito:', item);
      // Buscar el producto correspondiente para conocer su tipo.
      const prod = this.productos.find(p => p.id === item.id_producto);
      console.log('Producto encontrado para id', item.id_producto, ':', prod);
      
      // Verificar si es vinilo con comparación insensible a mayúsculas/minúsculas
      if (prod && prod.tipo && prod.tipo.toLowerCase().trim() === 'vinilo') {
        console.log('ES VINILO - Agregando a descuento');
        const precioUnit = Number(item.precio_unitario);
        const cantidad = Number(item.cantidad);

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

    // Ordenar de menor a mayor para que las unidades gratis sean las más baratas.
    preciosVinilos.sort((a, b) => a - b);

    const totalUnidades = preciosVinilos.length;
    const unidadesGratis = Math.floor(totalUnidades / 2);

    console.log('Total unidades vinilo:', totalUnidades);
    console.log('Unidades gratis:', unidadesGratis);

    let descuento = 0;
    for (let i = 0; i < unidadesGratis; i++) {
      descuento += preciosVinilos[i];
    }

    console.log('Descuento calculado:', descuento);
    console.log('=== FIN DEBUG ===');
    
    return descuento;
  }

  // Cambia la cantidad de un ítem del carrito.
  // Ahora trabaja correctamente con id_detalle_carrito proveniente del backend.
  cambiarCantidad(idDetalleCarrito: number, event: any): void {
    const nuevaCantidad = Number(event.target.value);

    this.carritoService.actualizarCantidad(idDetalleCarrito, nuevaCantidad).subscribe({
      next: (res: any) => {
        // El backend puede devolver el carrito dentro de res.carrito.
        // Por compatibilidad, también aceptamos res directo.
        const items = res.carrito ?? res ?? [];

        this.carrito = items;
        this.calcularTotal();
      }
    });
  }

  // Elimina un ítem del carrito usando su id_detalle_carrito.
  eliminar(idDetalleCarrito: number): void {
    this.carritoService.eliminarProducto(idDetalleCarrito).subscribe({
      next: (res: any) => {
        // Igual manejo de compatibilidad con res o res.carrito.
        const items = res.carrito ?? res ?? [];

        this.carrito = items;
        this.calcularTotal();
      }
    });
  }

  // Vacía completamente el carrito.
  vaciarCarrito(): void {
    this.carritoService.vaciarCarrito().subscribe({
      next: () => {
        // Resetea carrito y total al vaciarse.
        this.carrito = [];
        this.total = 0;
      }
    });
  }

  // Navega a la página de compra para finalizar el proceso.
  irACompra(): void {
    this.router.navigate(['/compra']);
  }
}
