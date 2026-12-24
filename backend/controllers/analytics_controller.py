
from fastapi import APIRouter, Depends, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_super_admin

from models.usuario import Usuario
from models.comercio import Comercio
from models.consorcio import Consorcio
from models.pedido import Pedido

from models.pedido_item import PedidoItem
from models.producto import Producto
from services.periodo_admin import filtros_mes, limites_mes


def sin_cache(response: Response):
    response.headers["Cache-Control"] = "private, no-store"


router = APIRouter(
    prefix="/admin/analytics",
    tags=["Admin Analytics"],
    dependencies=[Depends(get_current_super_admin), Depends(sin_cache)],
)


@router.get("/resumen")
def obtener_resumen(db: Session = Depends(get_db), mes: str | None = None):

    # Total de registros por entidad
    usuarios_total = db.scalar(
        select(func.count(Usuario.id))
    ) or 0

    comercios_total = db.scalar(
        select(func.count(Comercio.id))
    ) or 0

    consorcios_total = db.scalar(
        select(func.count(Consorcio.id))
    ) or 0

    pedidos_total = db.scalar(
        select(func.count(Pedido.id)).where(*filtros_mes(Pedido.fecha_creacion, mes))
    ) or 0

    # Entidades activas
    comercios_activos = db.scalar(
        select(func.count(Comercio.id)).where(
            Comercio.estado == "ACTIVO"
        )
    ) or 0

    consorcios_activos = db.scalar(
        select(func.count(Consorcio.id)).where(
            Consorcio.estado == "ACTIVO"
        )
    ) or 0

    # Importe promedio de todos los pedidos
    promedio_pedido = db.scalar(
        select(func.avg(Pedido.total)).where(*filtros_mes(Pedido.fecha_creacion, mes))
    )

    return {
        "usuarios_total": usuarios_total,
        "comercios_total": comercios_total,
        "consorcios_total": consorcios_total,
        "pedidos_total": pedidos_total,
        "comercios_activos": comercios_activos,
        "consorcios_activos": consorcios_activos,
        "promedio_pedido": (
            float(promedio_pedido)
            if promedio_pedido is not None
            else None
        ),
    }


# =========================
# PEDIDOS POR ESTADO
# =========================

@router.get("/pedidos-por-estado")
def obtener_pedidos_por_estado(
    db: Session = Depends(get_db), mes: str | None = None
):
    resultados = db.execute(
        select(
            Pedido.estado,
            func.count(Pedido.id).label("cantidad")
        )
        .where(*filtros_mes(Pedido.fecha_creacion, mes))
        .group_by(Pedido.estado)
        .order_by(Pedido.estado)
    ).all()

    total = sum(cantidad for _, cantidad in resultados)

    distribucion = [
        {
            "estado": estado,
            "cantidad": cantidad,
            "porcentaje": round(
                cantidad / total * 100, 2
            ) if total > 0 else 0
        }
        for estado, cantidad in resultados
    ]

    return {
        "total": total,
        "distribucion": distribucion
    }


# =========================
# ESTADISTICAS DE IMPORTES
# =========================

@router.get("/pedidos-importes")
def obtener_estadisticas_importes(
    db: Session = Depends(get_db), mes: str | None = None
):
    # Medidas descriptivas generales
    resultados = db.execute(
        select(
            func.count(Pedido.id).label("cantidad"),
            func.avg(Pedido.total).label("media"),
            func.min(Pedido.total).label("minimo"),
            func.max(Pedido.total).label("maximo"),
            func.stddev_pop(Pedido.total).label(
                "desviacion_estandar"
            )
        ).where(*filtros_mes(Pedido.fecha_creacion, mes))
    ).one()

    # Cuartiles y mediana
    cuartiles = db.execute(
        select(
            func.percentile_cont(0.25)
            .within_group(Pedido.total)
            .label("q1"),

            func.percentile_cont(0.50)
            .within_group(Pedido.total)
            .label("mediana"),

            func.percentile_cont(0.75)
            .within_group(Pedido.total)
            .label("q3")
        ).where(*filtros_mes(Pedido.fecha_creacion, mes))
    ).one()

    media = (
        float(resultados.media)
        if resultados.media is not None
        else None
    )

    desviacion = (
        float(resultados.desviacion_estandar)
        if resultados.desviacion_estandar is not None
        else None
    )

    q1 = (
        float(cuartiles.q1)
        if cuartiles.q1 is not None
        else None
    )

    q3 = (
        float(cuartiles.q3)
        if cuartiles.q3 is not None
        else None
    )

    # Rango total
    rango = (
        float(resultados.maximo - resultados.minimo)
        if resultados.minimo is not None
        and resultados.maximo is not None
        else None
    )

    # Rango intercuartilico
    rango_intercuartilico = (
        q3 - q1
        if q1 is not None and q3 is not None
        else None
    )

    # Coeficiente de variacion porcentual
    coeficiente_variacion = (
        desviacion / media * 100
        if media is not None
        and media != 0
        and desviacion is not None
        else None
    )

    return {
        "cantidad": resultados.cantidad,

        "media": media,

        "mediana": (
            float(cuartiles.mediana)
            if cuartiles.mediana is not None
            else None
        ),

        "minimo": (
            float(resultados.minimo)
            if resultados.minimo is not None
            else None
        ),

        "maximo": (
            float(resultados.maximo)
            if resultados.maximo is not None
            else None
        ),

        "desviacion_estandar": desviacion,

        "q1": q1,
        "q3": q3,

        "rango": rango,

        "rango_intercuartilico": rango_intercuartilico,

        "coeficiente_variacion": coeficiente_variacion
    }



# =========================
# EVOLUCIÓN TEMPORAL DE PEDIDOS
# =========================

@router.get("/pedidos-por-dia")
def obtener_pedidos_por_dia(
    db: Session = Depends(get_db), mes: str | None = None
):
    from datetime import datetime, timedelta
    from services.periodo_admin import ARGENTINA

    fecha_local = (func.date(func.timezone("America/Argentina/Buenos_Aires", Pedido.fecha_creacion))
                   if db.bind.dialect.name == "postgresql"
                   else func.date(Pedido.fecha_creacion, "-3 hours"))
    resultados = db.execute(select(fecha_local.label("fecha"), func.count(Pedido.id))
                            .where(*filtros_mes(Pedido.fecha_creacion, mes))
                            .group_by(fecha_local).order_by(fecha_local)).all()
    dias = {str(fecha): cantidad for fecha, cantidad in resultados}
    limites = limites_mes(mes)
    if limites:
        dia = limites[0].astimezone(ARGENTINA).date()
        fin = min(limites[1].astimezone(ARGENTINA).date(), datetime.now(ARGENTINA).date() + timedelta(days=1))
        while dia < fin:
            dias.setdefault(dia.isoformat(), 0)
            dia += timedelta(days=1)
    return {"total": sum(dias.values()),
            "evolucion": [{"fecha": f, "cantidad": dias[f]} for f in sorted(dias)]}




# =========================
# BOXPLOT - IMPORTES DE PEDIDOS
# =========================

@router.get("/pedidos-boxplot")
def obtener_boxplot_pedidos(
    db: Session = Depends(get_db), mes: str | None = None
):
    importes = db.scalars(
        select(Pedido.total)
        .where(Pedido.total.is_not(None), *filtros_mes(Pedido.fecha_creacion, mes))
        .order_by(Pedido.total)
    ).all()

    valores = [float(importe) for importe in importes]

    if not valores:
        return {
            "cantidad": 0,
            "q1": None,
            "mediana": None,
            "q3": None,
            "limite_inferior": None,
            "limite_superior": None,
            "bigote_inferior": None,
            "bigote_superior": None,
            "atipicos": []
        }

    def percentil(p):
        posicion = (len(valores) - 1) * p
        inferior = int(posicion)
        superior = min(inferior + 1, len(valores) - 1)
        fraccion = posicion - inferior

        return (
            valores[inferior] +
            (valores[superior] - valores[inferior]) * fraccion
        )

    q1 = percentil(0.25)
    mediana = percentil(0.50)
    q3 = percentil(0.75)

    rango_intercuartilico = q3 - q1

    limite_inferior = q1 - 1.5 * rango_intercuartilico
    limite_superior = q3 + 1.5 * rango_intercuartilico

    valores_normales = [
        valor for valor in valores
        if limite_inferior <= valor <= limite_superior
    ]

    atipicos = [
        valor for valor in valores
        if valor < limite_inferior
        or valor > limite_superior
    ]

    return {
        "cantidad": len(valores),
        "q1": q1,
        "mediana": mediana,
        "q3": q3,
        "limite_inferior": limite_inferior,
        "limite_superior": limite_superior,
        "bigote_inferior": min(valores_normales),
        "bigote_superior": max(valores_normales),
        "atipicos": atipicos
    }



# =========================
# DISTRIBUCION DE FRECUENCIAS
# =========================

from math import ceil, log2


@router.get("/pedidos-frecuencias")
def obtener_frecuencias_pedidos(
    db: Session = Depends(get_db), mes: str | None = None
):
    importes = db.scalars(
        select(Pedido.total)
        .where(Pedido.total.is_not(None), *filtros_mes(Pedido.fecha_creacion, mes))
        .order_by(Pedido.total)
    ).all()

    valores = [float(importe) for importe in importes]

    n = len(valores)

    if n == 0:
        return {
            "cantidad": 0,
            "numero_intervalos": 0,
            "amplitud": None,
            "intervalos": []
        }

    minimo = min(valores)
    maximo = max(valores)
    rango = maximo - minimo

    # Regla de Sturges
    k = max(1, ceil(1 + log2(n)))

    # Si todos los importes son iguales,
    # utilizamos un único intervalo.
    if rango == 0:
        k = 1
        amplitud = 1.0
    else:
        amplitud = rango / k

    intervalos = []
    frecuencia_acumulada = 0

    for i in range(k):
        limite_inferior = minimo + i * amplitud

        limite_superior = (
            maximo
            if i == k - 1
            else minimo + (i + 1) * amplitud
        )

        # Intervalos [inferior, superior),
        # excepto el último, que incluye el máximo.
        frecuencia = sum(
            1
            for valor in valores
            if limite_inferior <= valor
            and (
                valor < limite_superior
                or (
                    i == k - 1
                    and valor <= limite_superior
                )
            )
        )

        frecuencia_acumulada += frecuencia

        frecuencia_relativa = frecuencia / n
        frecuencia_relativa_acumulada = (
            frecuencia_acumulada / n
        )

        intervalos.append({
            "limite_inferior": round(limite_inferior, 2),
            "limite_superior": round(limite_superior, 2),
            "marca_clase": round(
                (limite_inferior + limite_superior) / 2,
                2
            ),
            "frecuencia_absoluta": frecuencia,
            "frecuencia_relativa": round(
                frecuencia_relativa, 4
            ),
            "frecuencia_acumulada": frecuencia_acumulada,
            "frecuencia_relativa_acumulada": round(
                frecuencia_relativa_acumulada, 4
            )
        })

    return {
        "cantidad": n,
        "numero_intervalos": k,
        "amplitud": round(amplitud, 2),
        "intervalos": intervalos
    }



# =========================
# ANALISIS COMERCIAL
# DISTRIBUCION DE PRODUCTOS
# =========================


@router.get("/productos-ventas")
def obtener_estadisticas_productos(
    db: Session = Depends(get_db), mes: str | None = None
):
    # Analizamos solamente pedidos entregados.
    # No incluimos pedidos cancelados o pendientes.

    resultados = db.execute(
        select(
            Producto.id.label("producto_id"),
            Producto.nombre.label("nombre"),
            Producto.comercio_id.label("comercio_id"),
            Comercio.nombre.label("comercio"),
            Producto.stock.label("stock_actual"),
            func.sum(PedidoItem.cantidad).label(
                "unidades"
            ),
            func.sum(PedidoItem.subtotal).label(
                "importe"
            ),
            func.count(
                func.distinct(Pedido.id)
            ).label("cantidad_pedidos")
        )
        .select_from(PedidoItem)
        .join(
            Pedido,
            Pedido.id == PedidoItem.pedido_id
        )
        .join(
            Producto,
            Producto.id == PedidoItem.producto_id
        )
        .join(
            Comercio,
            Comercio.id == Producto.comercio_id
        )
        .where(
            Pedido.estado == "ENTREGADO", *filtros_mes(Pedido.fecha_creacion, mes)
        )
        .group_by(
            Producto.id,
            Producto.nombre,
            Producto.comercio_id,
            Comercio.nombre,
            Producto.stock
        )
        .order_by(
            func.sum(PedidoItem.cantidad).desc(),
            Producto.id
        )
    ).all()

    # =========================
    # TOTALES GENERALES
    # =========================

    total_unidades = sum(
        int(item.unidades)
        for item in resultados
    )

    total_importe = sum(
        item.importe
        for item in resultados
    )

    total_productos = len(resultados)

    total_pedidos_entregados = db.scalar(
        select(func.count(Pedido.id))
        .where(Pedido.estado == "ENTREGADO", *filtros_mes(Pedido.fecha_creacion, mes))
    ) or 0

    productos = [
        {
            "producto_id": item.producto_id,
            "nombre": item.nombre,
            "comercio_id": item.comercio_id,
            "comercio": item.comercio,
            "stock_actual": item.stock_actual,
            "unidades": int(item.unidades),
            "importe": float(item.importe),
            "cantidad_pedidos": item.cantidad_pedidos
        }
        for item in resultados
    ]

    # =========================
    # PARETO POR UNIDADES
    # =========================

    pareto_unidades = []

    unidades_acumuladas = 0

    for producto in productos:

        unidades = producto["unidades"]

        unidades_acumuladas += unidades

        porcentaje = (
            unidades / total_unidades * 100
            if total_unidades > 0
            else 0
        )

        porcentaje_acumulado = (
            unidades_acumuladas / total_unidades * 100
            if total_unidades > 0
            else 0
        )

        pareto_unidades.append({
            **producto,
            "frecuencia_absoluta": unidades,
            "frecuencia_relativa": round(
                porcentaje, 2
            ),
            "frecuencia_acumulada": unidades_acumuladas,
            "porcentaje_acumulado": round(
                porcentaje_acumulado, 2
            )
        })

    # =========================
    # PARETO POR IMPORTE
    # =========================

    productos_por_importe = sorted(
        resultados,
        key=lambda item: (
            -item.importe,
            item.producto_id
        )
    )

    pareto_importes = []

    importe_acumulado = 0

    for item in productos_por_importe:

        importe_acumulado += item.importe

        porcentaje = (
            item.importe / total_importe * 100
            if total_importe > 0
            else 0
        )

        porcentaje_acumulado = (
            importe_acumulado / total_importe * 100
            if total_importe > 0
            else 0
        )

        pareto_importes.append({
            "producto_id": item.producto_id,
            "nombre": item.nombre,
            "comercio": item.comercio,
            "unidades": int(item.unidades),
            "importe": float(item.importe),
            "importe_acumulado": float(
                importe_acumulado
            ),
            "frecuencia_relativa": round(
                float(porcentaje), 2
            ),
            "porcentaje_acumulado": round(
                float(porcentaje_acumulado), 2
            )
        })

    # =========================
    # MODA DE PRODUCTOS
    # =========================

    maximo_unidades = max(
        (
            producto["unidades"]
            for producto in productos
        ),
        default=0
    )

    productos_modales = [
        producto
        for producto in productos
        if producto["unidades"] == maximo_unidades
        and maximo_unidades > 0
    ]

    # =========================
    # CONCENTRACION DEL 80%
    # =========================

    productos_prioritarios = []

    acumulado_prioritario = 0

    for producto in pareto_unidades:

        if total_unidades <= 0:
            break

        productos_prioritarios.append(producto)

        acumulado_prioritario += producto["unidades"]

        if acumulado_prioritario * 100 >= total_unidades * 80:
            break

    concentracion_prioritaria = (
        acumulado_prioritario / total_unidades * 100
        if total_unidades > 0
        else 0
    )

    # =========================
    # RESULTADO FINAL
    # =========================

    return {
        "pedidos_entregados": total_pedidos_entregados,
        "total_productos": total_productos,
        "total_unidades": total_unidades,
        "total_importe": float(total_importe),

        "promedio_unidades_por_producto": (
            round(total_unidades / total_productos, 2)
            if total_productos > 0
            else None
        ),

        "productos_modales": productos_modales,

        "cantidad_productos_prioritarios": len(
            productos_prioritarios
        ),

        "porcentaje_productos_prioritarios": round(
            len(productos_prioritarios)
            / total_productos * 100, 2
        ) if total_productos > 0 else 0,

        "concentracion_prioritaria": round(
            concentracion_prioritaria, 2
        ),

        "productos_prioritarios": productos_prioritarios,

        "pareto_unidades": pareto_unidades,

        "pareto_importes": pareto_importes
    }





