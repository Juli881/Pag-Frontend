import { Injectable, Inject, PLATFORM_ID, EventEmitter } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost/api_proyecto/public/users';
  private isBrowser: boolean;

  loginEvent = new EventEmitter<void>();

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  login(credentials: { email: string; password: string }): Observable<any> {
    const url = `${this.apiUrl}/login`;
    
    // CORRECCIÓN: Usar JSON en lugar de FormData
    const body = JSON.stringify({
      email: credentials.email.trim(),
      password: credentials.password
    });
    
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });

    console.log('🔐 Login Request:', { 
      url, 
      email: credentials.email.trim(),
      body: body 
    });

    return this.http.post<any>(url, body, { headers }).pipe(
      tap({
        next: (response) => {
          console.log('✅ Login exitoso', response);
          if (response?.token && this.isBrowser) {
            localStorage.setItem('token', response.token);
            localStorage.setItem('usuario', JSON.stringify(response.usuario));
            this.loginEvent.emit();
          }
        },
        error: (error: HttpErrorResponse) => {
          console.error('❌ Error en login:', {
            status: error.status,
            error: error.error,
            mensaje: error.error?.mensaje || 'Error desconocido'
          });
          throw error;
        }
      }),
      catchError((error: HttpErrorResponse) => {
        return throwError(() => error);
      })
    );
  }

  register(usuario: any): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
    
    return this.http.post(`${this.apiUrl}/register`, JSON.stringify(usuario), { headers });
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      this.loginEvent.emit();
    }
  }

  getToken(): string | null {
    return this.isBrowser ? localStorage.getItem('token') : null;
  }

  getUsuario(): any {
    if (!this.isBrowser) return null;
    const user = localStorage.getItem('usuario');
    return user ? JSON.parse(user) : null;
  }

  isLoggedIn(): boolean {
    return this.isBrowser && !!this.getToken();
  }

  esAdmin(): boolean {
    const user = this.getUsuario();
    return user && user.rol === 'admin';
  }
}