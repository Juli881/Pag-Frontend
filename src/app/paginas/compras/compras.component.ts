import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CompraService } from '../../servicios/compra.service';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './compras.component.html',
  styleUrls: ['./compras.component.css']
})
export class ComprasComponent implements OnInit {
  // Arreglo donde se almacenan todas las compras realizadas por el usuario.
  compras: any[] = [];

  // Indica si los datos aún se están cargando (para mostrar spinners o textos de carga).
  cargando: boolean = true;

  // Contiene mensajes de error si la carga de compras falla.
  error: string = '';

  // Compra seleccionada para mostrar detalles
  compraSeleccionada: any = null;

  // Estado de carga para detalles específicos
  cargandoDetalles: boolean = false;

  constructor(
    // Servicio encargado de obtener compras desde el backend.
    private compraService: CompraService
  ) {}

  // Al inicializar el componente, se dispara la carga de compras.
  ngOnInit(): void {
    this.cargarCompras();
  }

  // Llama al servicio para obtener todas las compras del usuario.
  cargarCompras(): void {
    console.log('Iniciando carga de compras...');
    console.log('Token en localStorage:', localStorage.getItem('token'));

    this.compraService.obtenerCompras().subscribe({
      // Si la petición es exitosa:
      next: (res: any) => {
        console.log('Respuesta de compras API:', res);
        
        // Verificar si la respuesta es un array o tiene una propiedad data
        let comprasArray = [];
        if (Array.isArray(res)) {
          comprasArray = res;
        } else if (res && res.data && Array.isArray(res.data)) {
          comprasArray = res.data;
        } else if (res && res.compras && Array.isArray(res.compras)) {
          comprasArray = res.compras;
        } else if (res && typeof res === 'object') {
          // Si es un objeto pero no tiene array, mostrar error
          console.error('La respuesta no es un array:', res);
          this.error = 'Formato de respuesta inválido del servidor';
          this.cargando = false;
          return;
        }
        
        this.compras = comprasArray.map((compra: any) => ({
          ...compra,
          detalles: compra.detalles_compra || [] // Mapear detalles_compra si existen
        }));
        console.log('Compras procesadas con detalles:', this.compras);
        this.cargando = false;   // Quita el estado de carga.
        
        if (comprasArray.length === 0) {
          console.log('No hay compras en la respuesta');
        }
      },

      // Si ocurre un error al cargar las compras:
      error: (err) => {
        console.error('Error al cargar compras:', err);
        this.error = 'No se pudieron cargar las compras.'; // Mensaje para mostrar en la vista.
        this.cargando = false;
        console.error(err); // Registro en consola para debugging.
      }
    });
  }

  // Mostrar/ocultar detalles de una compra
  async toggleDetalles(compra: any): Promise<void> {
    // Si ya está seleccionada, la ocultamos
    if (this.compraSeleccionada?.id_compra === compra.id_compra) {
      this.compraSeleccionada = null;
      return;
    }

    this.cargandoDetalles = true;
    this.compraSeleccionada = { 
      ...compra, 
      detalles_compra: [],
      fecha: compra.fecha || compra.fecha_compra || new Date().toISOString()
    };

    try {
      console.log('Solicitando detalles para compra ID:', compra.id_compra);
      const response = await this.compraService.obtenerDetallesCompra(compra.id_compra).toPromise();
      console.log('Respuesta de detalles:', response);
      
      if (response) {
        const responseBody = response.body || response;
        console.log('Datos de la respuesta:', responseBody);
        
        // Manejar diferentes formatos de respuesta
        if (responseBody.detalles_compra) {
          this.compraSeleccionada.detalles_compra = this.procesarDetalles(responseBody.detalles_compra);
        } else if (responseBody.detalles) {
          this.compraSeleccionada.detalles_compra = this.procesarDetalles(responseBody.detalles);
        } else if (Array.isArray(responseBody)) {
          this.compraSeleccionada.detalles_compra = this.procesarDetalles(responseBody);
        } else if (responseBody) {
          this.compraSeleccionada.detalles_compra = this.procesarDetalles([responseBody]);
        }
        
        console.log('Detalles procesados:', this.compraSeleccionada.detalles_compra);
      }
    } catch (error) {
      console.error('Error al cargar detalles de la compra:', error);
      this.compraSeleccionada.detalles_compra = [];
    } finally {
      this.cargandoDetalles = false;
    }
  }

  /**
   * Procesa los detalles de compra para asegurar que tengan la estructura correcta
   */
  private procesarDetalles(detalles: any[]): any[] {
    if (!Array.isArray(detalles)) {
      console.warn('Los detalles no son un array:', detalles);
      return [];
    }

    return detalles.map(detalle => ({
      id_producto: detalle.id_producto || detalle.producto_id || 0,
      nombre: detalle.nombre || detalle.nombre_producto || `Producto #${detalle.id_producto || 'N/A'}`,
      descripcion: detalle.descripcion || detalle.descripcion_producto || '',
      cantidad: Number(detalle.cantidad) || 0,
      precio_unitario: Number(detalle.precio_unitario || detalle.precio || 0),
      subtotal: Number(detalle.subtotal || (detalle.cantidad * (detalle.precio_unitario || detalle.precio || 0)) || 0)
    }));
  }

  /**
   * Calcula el total de la compra actual
   */
  calcularTotal(): number {
    if (!this.compraSeleccionada?.detalles_compra) return 0;
    
    return this.compraSeleccionada.detalles_compra.reduce((total: number, detalle: any) => {
      return total + (detalle.subtotal || 0);
    }, 0);
  }

  /**
   * Formatea una fecha en un formato legible
   */
  formatearFecha(fecha: string | Date): string {
    if (!fecha) return 'Fecha no disponible';
    
    const opciones: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    
    try {
      const fechaObj = typeof fecha === 'string' ? new Date(fecha) : fecha;
      return fechaObj.toLocaleDateString('es-ES', opciones);
    } catch (error) {
      console.error('Error al formatear fecha:', error);
      return 'Fecha inválida';
    }
  }
}