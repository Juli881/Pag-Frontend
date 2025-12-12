import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Producto } from '../../modelos/producto.model';
import { CarritoService } from '../../servicios/carrito.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css'
})
export class InicioComponent {

  constructor(private carritoService: CarritoService) {}

  productosDestacados: Producto[] = [
    {
      id: 1,
      nombre: 'Guitarra Eléctrica Fender',
      descripcion: 'Guitarra Stratocaster American Professional',
      precio: 300000,
      imagen: 'assets/guitarra10.png',
      stock: 5,
      disponibilidad: true
    },
    {
      id: 2,
      nombre: 'Amplificador Marshall 100W',
      descripcion: 'Amplificador combo con efectos integrados',
      precio: 100500,
      imagen: 'assets/amplificador2.png',
      stock: 3,
      disponibilidad: true
    },
    {
      id: 3,
      nombre: 'Bajo Ibanez 4 Cuerdas',
      descripcion: 'Bajo eléctrico profesional para estudio',
      precio: 280900,
      imagen: 'assets/bajo.jpg',
      stock: 7,
      disponibilidad: true
    },
    {
      id: 4,
      nombre: 'Guitarra Eléctrica Ibanez',
      descripcion: 'Bajo eléctrico profesional para estudio',
      precio: 200000,
      imagen: 'assets/guitarra5.png',
      stock: 7,
      disponibilidad: true
    }
  ];

  agregarAlCarrito(producto: Producto): void {
    console.log('Intentando agregar producto:', producto);
    this.carritoService.agregarAlCarrito(producto).subscribe({
      next: (r: any) => {
        console.log('Producto agregado correctamente', r);
        
        alert('Producto agregado al carrito');
      },
      error: (e: any) => {
        console.error('Error al agregar al carrito:', e);
        console.error('Detalles del error:', e.error);
        alert('Error al agregar el producto al carrito. Por favor, intente nuevamente.');
      }
    });
  }
}
