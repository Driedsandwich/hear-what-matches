# /// script
# requires-python = ">=3.11"
# dependencies = ["matplotlib==3.10.*", "pillow", "numpy"]
# ///
"""Build the test charts with known truth.

Every image comes with the true values AND the true pixel position of every tick
and every data point, so the checker can be scored against the drawing itself.
Run: uv run make_charts.py <out_dir>
"""
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import FuncFormatter
from PIL import Image

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

# id, kind, title, y label, labels, values, options
IN_SCOPE = [
    ("v01", "vbar", "Books borrowed per month", "Books", MONTHS[:6], [42, 55, 61, 38, 70, 84], {}),
    ("v02", "vbar", "Average test score by class", "Score", ["Class A", "Class B", "Class C", "Class D"], [71.5, 64.0, 82.5, 77.0], dict(grid=True, color="#b4452c")),
    ("v03", "vbar", "Visitors per year", "Visitors", ["2019", "2020", "2021", "2022", "2023"], [12400, 3100, 5200, 9800, 14300], dict(comma=True, spines=False, grid=True, color="#3d5a80")),
    ("v04", "vbar", "Share of trips by mode", "Share of trips", ["Walk", "Cycle", "Bus", "Train", "Car"], [0.21, 0.09, 0.17, 0.24, 0.29], dict(color="#6a4c93", dpi=150)),
    ("v05", "vbar", "Change in water level", "Change (cm)", MONTHS[:8], [4, 7, -3, -8, -5, 2, 6, 9], dict(zero=True, grid=True)),
    ("v06", "vbar", "Seedlings that survived", "Seedlings", ["Clay", "Sand", "Loam", "Peat"], [18, 9, 27, 22], dict(values=True, color="#4f772d")),
    ("v07", "vbar", "Response time by server", "Milliseconds", ["s1", "s2", "s3", "s4", "s5", "s6", "s7"], [212, 198, 240, 205, 221, 190, 233], dict(ymin=150, color="#222222", jpeg=60)),
    ("v08", "vbar", "Energy use by floor", "kWh", ["1F", "2F", "3F", "4F", "5F"], [530, 610, 480, 720, 655], dict(dark=True, color="#ffb703")),
    ("h01", "hbar", "Hours of sleep by age group", "Hours", ["Child", "Teen", "Adult", "Senior"], [10.5, 8.5, 7.0, 7.5], {}),
    ("h02", "hbar", "Plastic found on the beach", "Pieces", ["Bottles", "Bags", "Caps", "Straws", "Nets", "Cups"], [320, 210, 415, 150, 95, 180], dict(grid=True, color="#287271")),
    ("h03", "hbar", "Letters received by office", "Letters", ["North", "South", "East", "West"], [1450, 2300, 1900, 2750], dict(comma=True, color="#9b2226", dpi=150)),
    ("h04", "hbar", "Time spent on homework", "Minutes", ["Math", "Reading", "Science", "History", "Art"], [48, 35, 41, 26, 15], dict(spines=False, jpeg=70)),
    ("m01", "line", "Temperature through the day", "Degrees C", ["0", "3", "6", "9", "12", "15", "18", "21"], [11, 9, 10, 15, 21, 23, 18, 14], dict(marker="o", numeric=True, xlabel="Hour")),
    ("m02", "line", "Plant height by week", "Height (cm)", ["1", "2", "3", "4", "5", "6", "7", "8"], [2.0, 3.5, 6.0, 9.5, 14.0, 17.5, 19.5, 20.5], dict(marker="s", numeric=True, grid=True, xlabel="Week", color="#4f772d")),
    ("m03", "line", "Online orders per month", "Orders", MONTHS, [820, 790, 910, 980, 1040, 1010, 1180, 1240, 1130, 1290, 1520, 1710], dict(marker="o", comma=True, grid=True, color="#b4452c", dpi=150)),
    ("m04", "line", "Reservoir level", "Percent full", ["2016", "2017", "2018", "2019", "2020", "2021", "2022"], [88, 81, 76, 69, 74, 52, 47], dict(marker="D", spines=False)),
    ("m05", "line", "Profit and loss by quarter", "Million", ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"], [1.2, 0.4, -0.8, -1.5, 0.3, 2.1], dict(marker="o", zero=True, grid=True, color="#3d5a80")),
    ("m06", "line", "Heart rate during a run", "Beats per minute", ["0", "5", "10", "15", "20", "25", "30"], [72, 118, 141, 152, 158, 161, 126], dict(marker="o", numeric=True, ymin=60, jpeg=60, xlabel="Minute")),
    ("l01", "line", "Air pressure in the week", "hPa", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [1012, 1009, 1001, 996, 1004, 1015, 1018], dict(ymin=990)),
    ("l02", "line", "Bike rentals per month", "Rentals", MONTHS, [140, 160, 290, 410, 560, 640, 700, 690, 520, 380, 210, 130], dict(grid=True, color="#9b2226")),
    ("l03", "line", "Battery charge while idle", "Percent", ["0", "2", "4", "6", "8", "10"], [100, 93, 87, 78, 66, 51], dict(numeric=True, grid=True, xlabel="Hour", dark=True, color="#8ecae6")),
    ("l04", "line", "Sea ice in the bay", "Thousand km2", ["2000", "2004", "2008", "2012", "2016", "2020"], [64, 59, 47, 31, 38, 29], dict(numeric=True, color="#222222", dpi=150)),
    ("l05", "line", "Noise near the station", "Decibels", ["6", "9", "12", "15", "18", "21"], [48, 71, 66, 63, 74, 55], dict(numeric=True, xlabel="Hour", spines=False, jpeg=70)),
    ("l06", "line", "Reading speed by grade", "Words per minute", ["G1", "G2", "G3", "G4", "G5", "G6"], [53, 89, 107, 123, 139, 150], dict(grid=True, color="#6a4c93")),
]


def style(ax, fig, o):
    if o.get("dark"):
        fig.set_facecolor("#14181f")
        ax.set_facecolor("#14181f")
        for s in ax.spines.values():
            s.set_color("#d8dee9")
        ax.tick_params(colors="#d8dee9")
        for t in (ax.title, ax.xaxis.label, ax.yaxis.label):
            t.set_color("#d8dee9")
    if o.get("spines") is False:
        ax.spines[["top", "right"]].set_visible(False)


def px(ax, fig, x, y, h):
    a, b = ax.transData.transform((x, y))
    return [round(float(a), 2), round(float(h - b), 2)]


def save(fig, name, o):
    png = OUT / f"{name}.png"
    fig.savefig(png, dpi=fig.dpi, facecolor=fig.get_facecolor())
    if o.get("jpeg"):
        f = OUT / f"{name}.jpg"
        Image.open(png).convert("RGB").save(f, quality=o["jpeg"])
        png.unlink()
        return f.name
    return png.name


truth = []
for name, kind, title, ylab, labels, vals, o in IN_SCOPE:
    fig, ax = plt.subplots(figsize=(6.4, 4.2), dpi=o.get("dpi", 100))
    color = o.get("color", "#2a6f97")
    n = np.arange(len(vals))
    xs = np.array([float(v) for v in labels]) if o.get("numeric") else n
    if kind == "vbar":
        ax.bar(n, vals, color=color, width=0.62, zorder=2)
        ax.set_xticks(n, labels)
    elif kind == "hbar":
        ax.barh(n, vals, color=color, height=0.6, zorder=2)
        ax.set_yticks(n, labels)
        ax.invert_yaxis()
    else:
        ax.plot(xs, vals, color=color, marker=o.get("marker"), linewidth=2, zorder=3)
        ax.set_xticks(xs, labels)
    val_axis = ax.xaxis if kind == "hbar" else ax.yaxis
    if o.get("comma"):
        val_axis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:,.0f}"))
    if o.get("grid"):
        (ax.xaxis if kind == "hbar" else ax.yaxis).grid(True, color="#888888" if o.get("dark") else "#cccccc", linewidth=0.8, zorder=0)
    if o.get("zero"):
        ax.axhline(0, color="#333333", linewidth=1)
    if "ymin" in o:
        ax.set_ylim(bottom=o["ymin"])
    if o.get("values"):
        for i, v in enumerate(vals):
            ax.text(i, v, str(v), ha="center", va="bottom")
    ax.set_title(title)
    (ax.set_xlabel if kind == "hbar" else ax.set_ylabel)(ylab)
    if o.get("xlabel"):
        ax.set_xlabel(o["xlabel"])
    style(ax, fig, o)
    fig.tight_layout()
    fig.canvas.draw()
    h = fig.canvas.get_width_height()[1]
    w = fig.canvas.get_width_height()[0]
    lo, hi = sorted(ax.get_xlim() if kind == "hbar" else ax.get_ylim())
    ticks = [t for t in val_axis.get_ticklocs() if lo - 1e-9 <= t <= hi + 1e-9]
    x0, x1 = ax.get_xlim()
    y0, y1 = ax.get_ylim()
    a, b = px(ax, fig, x0, y0, h), px(ax, fig, x1, y1, h)
    tick_px = [px(ax, fig, t, y0, h)[0] if kind == "hbar" else px(ax, fig, x0, t, h)[1] for t in ticks]
    pts = [px(ax, fig, v, i, h) if kind == "hbar" else px(ax, fig, xs[i], v, h) for i, v in enumerate(vals)]
    truth.append(dict(
        id=name, file=save(fig, name, o), in_scope=True, kind=kind, title=title, value_label=ylab,
        size=[w, h], plot_box=[a[0], b[1], b[0], a[1]],
        ticks=[dict(value=round(float(t), 6), px=p) for t, p in zip(ticks, tick_px)],
        points=[dict(label=l, value=v, px=p) for l, v, p in zip(labels, vals, pts)],
    ))
    plt.close(fig)


def refuse(name, why, draw):
    fig, ax = plt.subplots(figsize=(6.4, 4.2), dpi=100)
    draw(ax)
    fig.tight_layout()
    truth.append(dict(id=name, file=save(fig, name, {}), in_scope=False, why=why))
    plt.close(fig)


def _log(ax):
    ax.plot(range(5), [1, 12, 90, 1100, 9500], marker="o")
    ax.set_yscale("log")
    ax.set_xticks(range(5), ["2000", "2005", "2010", "2015", "2020"])
    ax.set_title("Cost per unit (log scale)")


def _stack(ax):
    a, b = np.array([12, 18, 25, 30]), np.array([20, 14, 16, 9])
    ax.bar(range(4), a, label="Paper")
    ax.bar(range(4), b, bottom=a, label="Glass")
    ax.set_xticks(range(4), ["Q1", "Q2", "Q3", "Q4"])
    ax.legend()
    ax.set_title("Recycled waste (tonnes)")


def _dual(ax):
    ax.bar(range(5), [30, 42, 38, 55, 61], color="#9ecae1")
    ax.set_xticks(range(5), ["Mon", "Tue", "Wed", "Thu", "Fri"])
    ax.set_ylabel("Sales")
    bx = ax.twinx()
    bx.plot(range(5), [0.2, 0.35, 0.3, 0.5, 0.45], color="#d62728", marker="o")
    bx.set_ylabel("Return rate")
    ax.set_title("Sales and return rate")


def _pie(ax):
    ax.pie([38, 24, 29, 9], labels=["Yes", "No", "Maybe", "Don't know"], autopct="%d%%")
    ax.set_title("Would you move house?")


def _broken(ax):
    v = [5, 7, 6, 48]
    ax.bar(range(4), v)
    ax.set_xticks(range(4), ["A", "B", "C", "D"])
    ax.set_yticks([0, 2, 4, 6, 8, 48], ["0", "2", "4", "6", "8", "90"])
    ax.set_title("Axis whose labels do not match its spacing")


for args in [
    ("x01", "log axis", _log), ("x02", "stacked bars", _stack), ("x03", "two value axes", _dual),
    ("x04", "pie chart", _pie), ("x05", "tick labels do not fit a straight line", _broken),
]:
    refuse(*args)

(OUT / "truth.json").write_text(json.dumps(truth, indent=1))
print(len([t for t in truth if t["in_scope"]]), "in scope /", len([t for t in truth if not t["in_scope"]]), "to refuse")
