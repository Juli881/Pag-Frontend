import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FavoritoService {

  // BASE SIN .php Y SIN /agregar
  // La API está expuesta bajo /favoritos en el backend (evitar 404 en /favorites)
  private apiUrl = 'http://localhost/api_proyecto/public/favoritos';

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = (typeof localStorage !== 'undefined')
      ? localStorage.getItem('token') || ''
      : '';

    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  // GET /favoritos
  obtenerFavoritos(): Observable<any> {

    return this.http.get(this.apiUrl, {
      headers: this.getAuthHeaders()
    });
  }

  // POST /favoritos/toggle

  // El backend internamente decide si agrega o quita
  agregarFavorito(producto: any): Observable<any> {
    // FavoriteController::toggleFavorite espera 'producto_id' o 'product_id'
    const body = { producto_id: producto.id };

    return this.http.post(
      `${this.apiUrl}/toggle`,
      body,
      { headers: this.getAuthHeaders() }
    );
  }

  // Si quieres eliminar explícitamente, necesitarías una ruta DELETE que hoy NO existe.
  // Por ahora, para quitar de favoritos, también deberías usar /favoritos/toggle con el mismo body.

  eliminarFavorito(idProducto: number): Observable<any> {
    const body = { producto_id: idProducto };

    return this.http.post(
      `${this.apiUrl}/toggle`,
      body,
      { headers: this.getAuthHeaders() }
    );
  }
}