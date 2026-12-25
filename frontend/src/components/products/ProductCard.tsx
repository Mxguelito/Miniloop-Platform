import { precioVisible } from "../../utils/precioARS";
import type { Producto } from "../../services/api";
import Button from "../ui/Button";
import Card from "../ui/Card";
import FotoProducto from "./FotoProducto";
import "../../styles/components/fichas-producto.css";

interface ProductCardProps {
  producto: Producto;
  cantidad: number;
  bloqueado?: boolean;
  onAgregar: (producto: Producto) => void;
  onQuitar: (productoId: number) => void;
}

export default function ProductCard({producto,cantidad,bloqueado=false,onAgregar,onQuitar}:ProductCardProps) {
  const disponible=producto.estado==="ACTIVO"&&producto.stock>0;
  const puedeAgregar=disponible&&!bloqueado&&cantidad<producto.stock;
  return <Card id={`producto-${producto.id}`} className="product-card ficha-cliente" tabIndex={-1}>
    <FotoProducto comercioId={producto.comercio_id} productoId={producto.id} version={producto.foto_version} nombre={producto.nombre}/>
    <div className="ficha-cliente-contenido">
      {producto.categoria_producto&&<small className="ficha-categoria">{producto.categoria_producto}</small>}
      <h3>{producto.nombre}</h3>
      {producto.presentacion&&<span className="ficha-presentacion">{producto.presentacion}</span>}
      {producto.descripcion&&(producto.descripcion.length>100?<details className="ficha-detalles"><summary>Ver descripción</summary><p className="ficha-descripcion">{producto.descripcion}</p></details>:<p className="ficha-descripcion">{producto.descripcion}</p>)}
      <strong className="ficha-precio">{precioVisible(producto.precio)}</strong>
      <span className={`ficha-stock ${disponible?"":"ficha-stock--agotado"}`}>{disponible?"Disponible":"Agotado"}</span>
      {cantidad>0?<div className="ficha-cantidad">
        <Button variant="secondary" disabled={bloqueado} aria-label={`Quitar una unidad de ${producto.nombre}`} onClick={()=>onQuitar(producto.id)}>−</Button>
        <strong aria-label="Cantidad">{cantidad}</strong>
        <Button disabled={!puedeAgregar} aria-label={`Agregar una unidad de ${producto.nombre}`} onClick={()=>onAgregar(producto)}>+</Button>
      </div>:<Button fullWidth disabled={!puedeAgregar} onClick={()=>onAgregar(producto)}>{disponible?"+ Agregar":"Sin stock"}</Button>}
    </div>
  </Card>;
}
