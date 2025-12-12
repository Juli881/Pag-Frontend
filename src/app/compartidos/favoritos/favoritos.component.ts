import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FavoritoService } from '../../servicios/favorito.service';

@Component({
  selector: 'app-favoritos',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './favoritos.component.html',
  styleUrls: ['./favoritos.component.css']
})
export class FavoritosComponent implements OnInit {

  favoritos: any[] = [];
  cargando = false;
  error = '';

  constructor(private favoritoService: FavoritoService) {}

  ngOnInit(): void {
    this.cargarFavoritos();
  }

  cargarFavoritos(): void {
    this.cargando = true;
    this.error = '';

    this.favoritoService.obtenerFavoritos().subscribe({
      next: (res: any) => {
        // El backend puede devolver directamente productos o una lista de favoritos
        // Aquí asumimos que es un array
        this.favoritos = Array.isArray(res) ? res : [];
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar favoritos:', err);
        this.error = 'No se pudieron cargar tus favoritos.';
        this.cargando = false;
      }
    });
  }

  eliminarDeFavoritos(item: any): void {
    const idProducto = item.id || item.id_producto || item.producto_id;
    if (!idProducto) {
      console.warn('No se encontró id de producto para eliminar de favoritos', item);
      return;
    }

    this.favoritoService.eliminarFavorito(idProducto).subscribe({
      next: () => {
        this.favoritos = this.favoritos.filter(f => (f.id || f.id_producto || f.producto_id) !== idProducto);
      },
      error: (err) => {
        console.error('Error al eliminar de favoritos:', err);
        alert('No se pudo eliminar el producto de favoritos');
      }
    });
  }
}
