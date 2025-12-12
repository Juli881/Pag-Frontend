import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../servicios/auth.service';

@Component({
  selector: 'app-inicio-sesion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inicio-sesion.component.html',
  styleUrls: ['./inicio-sesion.component.css']
})
export class InicioSesionComponent {

  // Objeto que almacena las credenciales que el usuario ingresará en el formulario.
  // Se enlaza con ngModel en la plantilla.
  usuario = {
    email: '',
    password: ''
  };

  // Variable para mostrar mensajes de error en la vista.
  error: string = '';

  constructor(
    // Servicio encargado de manejar autenticación y comunicación con el backend.
    private authService: AuthService,

    // Router para redireccionar luego de iniciar sesión.
    private router: Router
  ) {}

  // Método llamado al enviar el formulario de inicio de sesión.
  iniciarSesion(): void {
    // Resetear mensajes de error previos
    this.error = '';

    // Validación de campos vacíos
    if (!this.usuario.email || !this.usuario.password) {
      this.error = 'Por favor ingrese su correo y contraseña.';
      return;
    }

    // Validación de formato de email
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(this.usuario.email)) {
      this.error = 'Por favor ingrese un correo electrónico válido.';
      return;
    }

    // Mostrar estado de carga si es necesario
    // this.cargando = true;

    // Llamar al servicio de autenticación
    this.authService.login(this.usuario).subscribe({
      next: (res) => {
        // Obtener datos del usuario del localStorage
        const user = JSON.parse(localStorage.getItem('usuario') || '{}');
        
        // Redirigir según el rol del usuario
        if (user.rol === 'admin') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/productos']);
        }
      },
      error: (error: any) => {
        console.error('Error al iniciar sesión:', error);
        
        // Manejar diferentes tipos de errores
        if (error.status === 401) {
          this.error = 'Credenciales incorrectas. Verifique su correo y contraseña.';
        } else if (error.status === 0) {
          this.error = 'No se pudo conectar al servidor. Verifique su conexión a internet.';
        } else {
          this.error = 'Error al iniciar sesión. Por favor intente nuevamente.';
        }
        
        // Resetear estado de carga si es necesario
        // this.cargando = false;
      }
    });
  }
}
