import { useState } from "react";
import Button from "../ui/Button";
import { validarBeneficio, canjearBeneficio, type CanjeComercio } from "../../services/api/canje-comunitario";

export default function ValidarBeneficio({id}: {id:number}) {
  const [codigo,setCodigo]=useState("");
  const [resultado,setResultado]=useState<CanjeComercio|null>(null);
  const [error,setError]=useState("");
  const [ocupado,setOcupado]=useState(false);
  const [aviso,setAviso]=useState("");
  async function validar(confirmar:boolean) {
    if (ocupado) return;
    if (confirmar && (!resultado || resultado.canjeado || !window.confirm("¿Confirmar que vas a entregar el beneficio indicado? Cada código se puede usar una sola vez."))) return;
    setOcupado(true); setError(""); setAviso("");
    try {
      const r=await (confirmar?canjearBeneficio(id,codigo.trim()):validarBeneficio(id,codigo.trim()));
      setResultado(r);
      if(confirmar) setAviso("Canje confirmado. Entregá el beneficio acordado.");
    } catch(e) {setResultado(null);setError(e instanceof Error?e.message:"No pudimos consultar el código.");}
    finally {setOcupado(false);}
  }
  return <section className="ventas-card">
    <h2>Canjear beneficio de fidelidad</h2>
    <p>Ingresá el código que te muestra el cliente. Verificá el beneficio antes de confirmarlo. No se modifica ninguna venta ni se realiza un cobro.</p>
    <form className="fidelidad-progreso" onSubmit={e=>{e.preventDefault();void validar(false)}}>
      <label>Código del vecino<input required minLength={22} maxLength={22} value={codigo} disabled={ocupado} onChange={e=>{setCodigo(e.target.value);setResultado(null);setError("");setAviso("");}}/></label>
      <Button type="submit" disabled={ocupado}>Verificar código</Button>
    </form>
    {resultado&&<><strong>{resultado.titulo}</strong><p>{resultado.canjeado?"Este código ya fue canjeado.":"Código disponible para un canje."}</p>
    {!resultado.canjeado&&<Button disabled={ocupado} onClick={()=>void validar(true)}>Confirmar canje</Button>}</>}
    {error&&<p role="alert" className="ventas-error">{error}</p>}
    {aviso&&<p role="status">{aviso}</p>}
  </section>;
}
