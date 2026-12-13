from collections import defaultdict
from decimal import Decimal, ROUND_HALF_UP
from pydantic import BaseModel, ConfigDict, Field, model_validator
from typing import Annotated, Literal

Minor = Annotated[int, Field(strict=True, ge=0, le=10**15)]
Reference = Annotated[str, Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_.:-]+$")]

class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid")

class Line(Contract):
    account: Reference
    debit: Minor = 0
    credit: Minor = 0
    @model_validator(mode="after")
    def check(self):
        if (self.debit > 0) == (self.credit > 0):
            raise ValueError("Exactly one side must be positive")
        return self

class Journal(Contract):
    lines: list[Line] = Field(min_length=2, max_length=1000)

def journal(data: Journal):
    debit = sum(x.debit for x in data.lines)
    credit = sum(x.credit for x in data.lines)
    return {"valid": debit == credit and debit > 0, "debit_minor": debit, "credit_minor": credit, "difference_minor": debit-credit}

class Tax(Contract):
    subtotal_minor: Minor
    rate_bps: int = Field(strict=True, ge=0, le=10000)

def tax(data: Tax):
    amount = int((Decimal(data.subtotal_minor)*data.rate_bps/10000).quantize(Decimal(1), rounding=ROUND_HALF_UP))
    return {"subtotal_minor": data.subtotal_minor, "tax_minor": amount, "total_minor": data.subtotal_minor+amount, "rate_bps": data.rate_bps}

class Entry(Contract):
    reference: Reference
    amount_minor: Minor

class Reconciliation(Contract):
    expected: list[Entry] = Field(max_length=1000)
    actual: list[Entry] = Field(max_length=1000)

def reconcile(data: Reconciliation):
    groups = []
    for items in (data.expected, data.actual):
        g = defaultdict(list)
        for x in items: g[x.reference].append(x.amount_minor)
        groups.append(g)
    a,b=groups
    rows=[]
    for key in sorted(a.keys() | b.keys()):
        x,y=a.get(key,[]),b.get(key,[])
        status = "DUPLICATE" if len(x)>1 or len(y)>1 else "MISSING" if not y else "UNEXPECTED" if not x else "MATCHED" if x==y else "MISMATCH"
        rows.append({"reference":key,"expected_minor":sum(x),"actual_minor":sum(y),"status":status})
    return {"rows":rows,"matched":sum(x["status"]=="MATCHED" for x in rows),"exceptions":sum(x["status"]!="MATCHED" for x in rows)}

class MetricRow(Contract):
    status: Reference
    count: int = Field(strict=True, ge=0, le=10**9)
    amount_minor: int = Field(strict=True, ge=0, le=10**18)

class Report(Contract):
    module: Literal['finance','procurement','sales','inventory']
    rows: list[MetricRow] = Field(max_length=100)

def report(data: Report):
    rows=sorted((r.model_dump() for r in data.rows),key=lambda r:r['status'])
    return {"module":data.module,"rows":rows,"record_count":sum(r['count'] for r in rows),"amount_minor":sum(r['amount_minor'] for r in rows),"basis":"inventory: warehouse-product groups by availability, no valuation; other modules: document totals, not recognized revenue or cash"}
