"""Response models for the Command workspace endpoints.

extra="allow": these payloads evolve with the frontend — declared fields are
validated/documented, undeclared fields pass through untouched.
"""
from typing import Optional

from pydantic import BaseModel, ConfigDict


class SignalFreshnessResponse(BaseModel):
    model_config = ConfigDict(extra="allow")

    dates: dict[str, str]
    as_of: str


class StrategyPnlRow(BaseModel):
    model_config = ConfigDict(extra="allow")

    strategy_id: str
    name: str
    closed_trades: int
    win_rate: Optional[float] = None
    cum_pnl: Optional[float] = None
    ytd_pnl: Optional[float] = None


class StrategyPnlResponse(BaseModel):
    model_config = ConfigDict(extra="allow")

    book: str
    as_of: str
    strategies: list[StrategyPnlRow]
    total_closed: int
    total_wins: int
    total_cum_pnl: Optional[float] = None


class SimAccount(BaseModel):
    model_config = ConfigDict(extra="allow")

    capital: float
    allocated: float
    open_mv: float
    cash: float
    exposure_pct: Optional[float] = None
    currency: str = "USD"


class BookOverviewStats(BaseModel):
    model_config = ConfigDict(extra="allow")

    closed_trades: int
    win_rate: Optional[float] = None
    open_trades: int
    ytd_pnl: Optional[float] = None
    cum_pnl: Optional[float] = None


class BookOverviewResponse(BaseModel):
    model_config = ConfigDict(extra="allow")

    book: str
    as_of: str
    stats: BookOverviewStats
    account: Optional[SimAccount] = None
