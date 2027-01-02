from utils.branding_pdf import brand_image
from io import BytesIO
from html import escape
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from services.informe_economico_service import InformeEconomicoService


def render_cuenta(detalle, consorcio, fecha):
    out = BytesIO()
    styles = getSampleStyleSheet()
    p = lambda text: Paragraph(escape(str(text)), styles["Normal"])
    money = InformeEconomicoService._moneda
    tabla = InformeEconomicoService._tabla
    story = [brand_image(), Paragraph("AURALOVI | Estado de cuenta", styles["Title"]),
             p(consorcio), p(f"Unidad {detalle.identificador} · Emisión {fecha}"), Spacer(1, 12)]
    story.append(tabla([["Concepto", "Importe"]] + [[x, money(y)] for x,y in [
        ("Capital emitido", detalle.total_emitido), ("Capital pagado", detalle.total_pagado),
        ("Capital pendiente", detalle.saldo_pendiente), ("Capital vencido", detalle.capital_vencido),
        ("Recargos pendientes", detalle.recargos_pendientes), ("Saldo total", detalle.saldo_total)]], [300, 210]))
    story.append(Paragraph("Expensas", styles["Heading2"]))
    story.append(tabla([["Período", "Importe", "Pagado", "Pendiente", "Vence"]] + [
        [f"{e.mes or '—'}/{e.anio or '—'}", money(e.monto), money(e.capital_pagado),
         money(e.capital_pendiente), str(e.fecha_vencimiento or "—")] for e in detalle.expensas
    ], [80, 110, 110, 110, 100]))
    expensas = {e.id: e for e in detalle.expensas}
    def referencia(expensa_id):
        e = expensas.get(expensa_id)
        return f"Expensa #{expensa_id} · {e.mes or '—'}/{e.anio or '—'}" if e else f"Expensa #{expensa_id}"

    story.append(Paragraph("Recargos", styles["Heading2"]))
    story.append(tabla([["Tipo / fecha", "Motivo", "Importe", "Pagado"]] + [
        [p(f"#{r.id} {r.tipo} {r.porcentaje}% · {r.fecha} · {referencia(r.expensa_id)}"), p(r.motivo + (f" · ANULADO: {r.motivo_anulacion}" if r.anulado_en else "")),
         money(r.monto), money(r.monto_pagado)] for r in detalle.recargos], [130, 190, 95, 95]))
    story.append(Paragraph("Cobros vinculados", styles["Heading2"]))
    story.append(tabla([["Fecha", "Concepto", "Importe"]] + [
        [str(x.fecha), p(f"Recargo #{x.recargo_id}" if x.recargo_id else referencia(x.expensa_id)),money(x.monto)]
        for x in detalle.pagos], [100, 260, 150]))
    story.append(p("Estado informativo según registros del sistema. No es un certificado ejecutivo de deuda. Los pagos completos históricos figuran en las expensas."))
    SimpleDocTemplate(out, pagesize=A4, leftMargin=42,rightMargin=42,topMargin=42,bottomMargin=42).build(story)
    return out.getvalue()
