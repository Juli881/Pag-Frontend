-- Query SQL para obtener compras con detalles y nombres de productos
SELECT 
    c.id_compra,
    c.fecha,
    c.total,
    dc.id_detalle_compra,
    dc.id_producto,
    dc.cantidad,
    dc.precio_unitario,
    dc.subtotal,
    p.nombre,
    p.descripcion,
    p.imagen,
    p.tipo
FROM compras c
LEFT JOIN detalles_compra dc ON c.id_compra = dc.id_compra
LEFT JOIN products p ON dc.id_producto = p.id
WHERE c.id_usuario = :id_usuario
ORDER BY c.fecha DESC, dc.id_detalle_compra;

-- Formato esperado de respuesta JSON:
{
  "success": true,
  "compras": [
    {
      "id_compra": 1,
      "fecha": "2025-01-01 12:00:00",
      "total": 100.00,
      "detalles_compra": [
        {
          "id_detalle_compra": 1,
          "id_compra": 1,
          "id_producto": 1,
          "cantidad": 2,
          "precio_unitario": 50.00,
          "subtotal": 100.00,
          "nombre": "Guitarra Eléctrica",
          "descripcion": "Guitarra eléctrica de alta calidad",
          "imagen": "guitarra.jpg",
          "tipo": "guitarra"
        }
      ]
    }
  ]
}
