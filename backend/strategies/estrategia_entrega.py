
from abc import ABC, abstractmethod
from decimal import Decimal


class EstrategiaEntrega(ABC):

    @abstractmethod
    def calcular_total(self, total_productos: Decimal) -> Decimal:
        pass
