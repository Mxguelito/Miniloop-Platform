
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_super_admin

from models.usuario import Usuario
from models.comercio import Comercio
from models.consorcio import Consorcio
from models.pedido import Pedido


router = APIRouter(
    prefix="/admin/analytics",
    tags=["Admin Analytics"],
    dependencies=[Depends(get_current_super_admin)],
)


@router.get("/resumen")
def obtener_resumen(db: Session = Depends(get_db)):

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
        select(func.count(Pedido.id))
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
        select(func.avg(Pedido.total))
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
    db: Session = Depends(get_db)
):
    resultados = db.execute(
        select(
            Pedido.estado,
            func.count(Pedido.id).label("cantidad")
        )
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
    db: Session = Depends(get_db)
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
        )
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
        )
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
    db: Session = Depends(get_db)
):
    resultados = db.execute(
        select(
            func.date(
                Pedido.fecha_creacion
            ).label("fecha"),
            func.count(
                Pedido.id
            ).label("cantidad")
        )
        .group_by(
            func.date(Pedido.fecha_creacion)
        )
        .order_by(
            func.date(Pedido.fecha_creacion)
        )
    ).all()

    return {
        "total": sum(
            cantidad
            for _, cantidad in resultados
        ),
        "evolucion": [
            {
                "fecha": fecha.isoformat(),
                "cantidad": cantidad
            }
            for fecha, cantidad in resultados
        ]
    }




# =========================
# BOXPLOT - IMPORTES DE PEDIDOS
# =========================

@router.get("/pedidos-boxplot")
def obtener_boxplot_pedidos(
    db: Session = Depends(get_db)
):
    importes = db.scalars(
        select(Pedido.total)
        .where(Pedido.total.is_not(None))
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
    db: Session = Depends(get_db)
):
    importes = db.scalars(
        select(Pedido.total)
        .where(Pedido.total.is_not(None))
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
    k = max(1, ceil(1 + 3.322 * log2(n) / log2(10)))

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





