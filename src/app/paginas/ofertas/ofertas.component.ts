import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../servicios/product.service';
import { CarritoService } from '../../servicios/carrito.service';

@Component({
  selector: 'app-ofertas',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ofertas.component.html',
  styleUrls: ['./ofertas.component.css']
})
export class OfertasComponent implements OnInit {

  vinilos: any[] = [];
  cargando = true;
  error = '';

  constructor(
    private productService: ProductService,
    private carritoService: CarritoService
  ) {}

  ngOnInit(): void {
    this.cargarVinilos();
  }

  private cargarVinilos(): void {
    this.productService.obtenerProductos().subscribe({
      next: (productos: any[]) => {
        this.vinilos = (productos || []).filter(p => p.tipo && p.tipo.toLowerCase().trim() === 'vinilo');
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar productos para ofertas:', err);
        this.error = 'No se pudieron cargar las ofertas de vinilos.';
        this.cargando = false;
      }
    });
  }

  agregarAlCarrito(producto: any): void {
    this.carritoService.agregarAlCarrito(producto).subscribe({
      next: () => {
        alert('Vinilo agregado al carrito');
      },
      error: (err) => {
        console.error('Error al agregar vinilo al carrito desde ofertas:', err);
        alert('No se pudo agregar el vinilo al carrito');
      }
    });
  }
}
