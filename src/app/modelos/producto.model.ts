
export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen: string;
  stock: number;
  disponibilidad?: boolean; 
  cantidad?: number;        
  tipo?: string;            // Tipo para filtro de productos
 
}