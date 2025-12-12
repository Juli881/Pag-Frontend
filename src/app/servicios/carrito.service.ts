import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class CarritoService {

  // URL base del backend para las rutas del carrito.
  private apiUrl = 'http://localhost/api_proyecto/public/carrito';

  // BehaviorSubject almacena el estado actual del carrito de forma reactiva.
  // Cualquier componente suscrito se actualiza automáticamente cuando cambia.
  private carritoSubject = new BehaviorSubject<any[]>([]);

  // Observable público para que otros componentes se suscriban.
  carrito$ = this.carritoSubject.asObservable();

  constructor(private http: HttpClient) {}

  // -------------------------------------------------------------------
  // Agrega token del usuario a los headers para todas las peticiones.
  // -------------------------------------------------------------------
  private getHeaders() {
    const token = localStorage.getItem('token');
    
    if (!token) {
      console.error('No se encontró el token de autenticación');
      // Redirigir al login o manejar la falta de token
      window.location.href = '/login'; // Ajusta la ruta según tu aplicación
      throw new Error('No autenticado');
    }

    // Verificar que el token no sea 'null' o 'undefined' como string
    if (token === 'null' || token === 'undefined') {
      console.error('Token inválido:', token);
      localStorage.removeItem('token');
      window.location.href = '/login'; // Ajusta la ruta según tu aplicación
      throw new Error('Token inválido');
    }

    return {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      })
    };
  }

  // ===============================================================
  // OBTENER CARRITO DESDE LA API
  // ===============================================================
  obtenerCarrito(): Observable<any[]> {
    // Llama al endpoint GET /carrito (sin agregar nada más a la URL)
    return this.http.get<any[]>(this.apiUrl, this.getHeaders());
  }

  // ===============================================================
  // CARGA INICIAL DEL CARRITO AL INICIAR LA APP O EL NAV
  // ===============================================================
  cargarCarrito(): void {
    this.obtenerCarrito().subscribe({
      next: items => {
        // Actualiza el observable con los items recibidos.
        this.carritoSubject.next(items);
      },
      error: (error) => {
        console.error('Error cargando carrito:', error);
        // Si falla, se vacía para evitar inconsistencias.
        this.carritoSubject.next([]);
      }
    });
  }

  // ===============================================================
  // PERMITE FORZAR EL CAMBIO DEL CARRITO DESDE AFUERA
  // ===============================================================
  setCarrito(items: any[]) {
    this.carritoSubject.next(items);
  }

  // ===============================================================
  // AGREGAR PRODUCTO AL CARRITO
  // ===============================================================
  agregarAlCarrito(producto: any): Observable<any> {
    // IMPORTANTE: La URL debe ser solo 'agregar' porque apiUrl ya incluye '/carrito'
    const url = `${this.apiUrl}/agregar`;
    
    console.log('URL de la API:', url);
    // Asegurarse de que el precio sea un número, no un string
    const precio = Number(producto.precio || producto.precio_unitario);
    
    const requestBody = {
      id_producto: Number(producto.id || producto.id_producto),
      cantidad: Number(producto.cantidad || 1),
      precio_unitario: precio
    };
    
    console.log('Datos procesados para enviar:', JSON.parse(JSON.stringify(requestBody)));
    
    console.log('Datos del producto a enviar:', requestBody);
    
    const headers = this.getHeaders();
    console.log('Headers de la petición:', headers);
    
    return this.http.post<any>(url, requestBody, headers).pipe(
      tap({
        next: (r) => {
          console.log('Respuesta del servidor:', r);
          // Si la respuesta incluye carrito actualizado, se propaga el cambio.
          if (r?.carrito) {
            this.carritoSubject.next(r.carrito);
          }
        },
        error: (error) => {
          console.error('Error en la petición:', {
            status: error.status,
            statusText: error.statusText,
            url: error.url,
            headers: error.headers,
            error: error.error
          });
          
          if (error.status === 0) {
            console.error('No se pudo conectar al servidor. Verifica que el backend esté en ejecución.');
          } else if (error.status === 401) {
            console.error('No autorizado. Por favor, inicia sesión.');
          } else if (error.status === 404) {
            console.error('Endpoint no encontrado. Verifica la URL de la API.');
          }
          
          throw error; // Re-lanzar el error para que lo maneje el componente
        }
      })
    );
  }

  // ===============================================================
  // ACTUALIZAR CANTIDAD DE UN ÍTEM DEL CARRITO
  // ===============================================================
  actualizarCantidad(idDetalleCarrito: number, cantidad: number): Observable<any> {
    // IMPORTANTE: La URL debe ser 'actualizar/{id}' porque apiUrl ya incluye '/carrito'
    const url = `${this.apiUrl}/actualizar/${idDetalleCarrito}`;
    
    console.log('URL de actualizar:', url); // Para debug
    
    return this.http.put<any>(
      url,
      { cantidad },
      this.getHeaders()
    ).pipe(
      tap((r: any) => {
        // Si viene carrito actualizado, lo enviamos al observable global.
        if (r?.carrito) {
          this.carritoSubject.next(r.carrito);
        }
      })
    );
  }

  // ===============================================================
  // ELIMINAR PRODUCTO DEL CARRITO
  // ===============================================================
  eliminarProducto(idDetalleCarrito: number): Observable<any> {
    // IMPORTANTE: La URL debe ser 'eliminar/{id}' porque apiUrl ya incluye '/carrito'
    const url = `${this.apiUrl}/eliminar/${idDetalleCarrito}`;
    
    console.log('URL de eliminar:', url); // Para debug
    
    return this.http.delete<any>(
      url,
      this.getHeaders()
    ).pipe(
      tap((r: any) => {
        // Actualización reactiva del estado del carrito.
        if (r?.carrito) {
          this.carritoSubject.next(r.carrito);
        }
      })
    );
  }

  // ===============================================================
  // VACIAR TODO EL CARRITO
  // ===============================================================
  vaciarCarrito(): Observable<any> {
    // IMPORTANTE: La URL debe ser 'vaciar' porque apiUrl ya incluye '/carrito'
    const url = `${this.apiUrl}/vaciar`;
    
    console.log('URL de vaciar:', url); // Para debug
    
    return this.http.delete<any>(
      url,
      this.getHeaders()
    ).pipe(
      tap((r: any) => {
        // Vacía el carrito global, independientemente de la respuesta del backend
        this.carritoSubject.next([]);
      })
    );
  }
}