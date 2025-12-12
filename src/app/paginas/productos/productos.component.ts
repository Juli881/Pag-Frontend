import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../servicios/product.service';
import { CarritoService } from '../../servicios/carrito.service';
import { FavoritoService } from '../../servicios/favorito.service';
import { Producto } from '../../modelos/producto.model';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './productos.component.html',
  styleUrls: ['./productos.component.css']
})
export class ProductosComponent implements OnInit {

  // Lista de productos
  productos: Producto[] = [];
  productosFiltrados: Producto[] = [];
  
  // Filtros
  filtroTipo: string = 'todos';
  filtroMinPrecio: number | null = null;
  filtroMaxPrecio: number | null = null;
  filtroBusqueda: string = '';
  ordenarPor: string = 'nombre';
  
  // Tipos disponibles para el filtro - AÑADIR ESTA PROPIEDAD
  tiposDisponibles: string[] = ['todos', 'guitarra', 'amplificador', 'vinilo'];
  
  // Estados
  cargando = true;
  error = '';

  constructor(
    private productService: ProductService,
    private carritoService: CarritoService,
    private favoritoService: FavoritoService
  ) {}

  ngOnInit(): void {
    this.cargarProductos();
  }

  cargarProductos(): void {
    this.productService.obtenerProductos().subscribe({
      next: (res: Producto[]) => {
        this.productos = res.map(producto => ({
          ...producto,
          disponibilidad: producto.stock > 0
        }));
        this.productosFiltrados = [...this.productos];
        // Extraer tipos únicos de la base de datos si existen
        this.extraerTiposDisponibles();
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar productos:', err);
        this.error = 'No se pudieron cargar los productos.';
        this.cargando = false;
      }
    });
  }

  // Método para extraer tipos únicos de productos
  extraerTiposDisponibles(): void {
    const productosConTipo = this.productos.filter(p => p.tipo);
    if (productosConTipo.length > 0) {
      const tipos = productosConTipo.map(p => p.tipo!).filter(Boolean);
      const tiposUnicos = [...new Set(tipos)];
      this.tiposDisponibles = ['todos', ...tiposUnicos];
    }
  }

  // Método para aplicar filtros
  aplicarFiltros(): void {
    let filtrados = [...this.productos];

    // Filtro por tipo
    if (this.filtroTipo !== 'todos') {
      filtrados = filtrados.filter(p => 
        p.tipo ? p.tipo === this.filtroTipo : false
      );
    }

    // Filtro por precio mínimo
    if (this.filtroMinPrecio !== null && this.filtroMinPrecio > 0) {
      const minPrecio = this.filtroMinPrecio; // Store in local variable to help TypeScript with type narrowing
      filtrados = filtrados.filter(p => p.precio >= minPrecio);
    }

    // Filtro por precio máximo
    if (this.filtroMaxPrecio !== null && this.filtroMaxPrecio > 0) {
      const maxPrecio = this.filtroMaxPrecio; // Store in local variable to help TypeScript with type narrowing
      filtrados = filtrados.filter(p => p.precio <= maxPrecio);
    }

    // Filtro por búsqueda
    if (this.filtroBusqueda.trim() !== '') {
      const busqueda = this.filtroBusqueda.toLowerCase().trim();
      filtrados = filtrados.filter(p => 
        p.nombre.toLowerCase().includes(busqueda) ||
        p.descripcion.toLowerCase().includes(busqueda)
      );
    }

    // Ordenar resultados
    this.productosFiltrados = this.ordenarProductos(filtrados);
  }

  // Método para ordenar productos
  ordenarProductos(productos: Producto[]): Producto[] {
    const copia = [...productos];
    
    switch (this.ordenarPor) {
      case 'precio-asc':
        return copia.sort((a, b) => a.precio - b.precio);
      case 'precio-desc':
        return copia.sort((a, b) => b.precio - a.precio);
      case 'nombre-asc':
        return copia.sort((a, b) => a.nombre.localeCompare(b.nombre));
      case 'nombre-desc':
        return copia.sort((a, b) => b.nombre.localeCompare(a.nombre));
      default:
        return copia;
    }
  }

  // Método para limpiar filtros
  limpiarFiltros(): void {
    this.filtroTipo = 'todos';
    this.filtroMinPrecio = null;
    this.filtroMaxPrecio = null;
    this.filtroBusqueda = '';
    this.ordenarPor = 'nombre';
    this.productosFiltrados = [...this.productos];
  }

  // Método para agregar al carrito
  agregarAlCarrito(producto: Producto): void {
    if (producto.stock > 0) {
      this.carritoService.agregarAlCarrito(producto).subscribe({
        next: () => {
          console.log('Producto agregado al carrito');
          alert('Producto agregado al carrito');
        },
        error: err => console.error(err)
      });
    } else {
      alert('Producto no disponible');
    }
  }

  // Método para agregar a favoritos
  agregarAFavoritos(producto: Producto): void {
    if (producto.stock > 0) {
      this.favoritoService.agregarFavorito(producto).subscribe({
        next: () => {
          console.log('Producto agregado a favoritos');
          alert('Producto agregado a favoritos');
        },
        error: (err) => console.error(err)
      });
    } else {
      alert('Producto no disponible');
    }
  }
}