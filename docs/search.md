# Search

The laboratory has one search box at the top of the navigation. It looks through the whole lab, and it also understands a short requirement such as “NPN 100V 10A” or “резистор 10 кОм”. Typing opens a list immediately. Enter or a click opens the highlighted row. **Show all results** opens `/search?q=...` with a longer list.

The dropdown keeps about six matches of each ordinary kind (parts, packages, cells, and so on) and up to eight parts that satisfy a specification. The full results page raises those limits to fifteen. Specification matches are listed first. A one-line reading of the requirement, such as `BJTs (NPN) · at least 100 V · at least 10 A`, is shown above the hits so you can see how the phrase was understood.

For a table you can sort and filter by every rating of the chosen types, use **Finder** (`/finder`). That page is separate from this phrase search.

Archived component models are omitted from specification matches. They can still appear in a name search, marked Archived.

## Name and text search

Any phrase that is not only a specification is also matched as text, case-insensitive, against:

| Kind | What is matched | Opens |
| --- | --- | --- |
| Part | Name, manufacturer, manufacturer part number, description, notes, supplier part number, and text specifications | The part |
| Category | Category name or description | The catalog filtered to that category |
| Package | Component footprint name, size, or comment | The package page |
| Battery package | Cell format name, size, or comment | The battery-package page |
| Chemistry | Chemistry name or notes | The chemistry page |
| Battery model | Manufacturer, model, chemistry, form factor, notes | The model on the battery lab page |
| Cell | Cell code, notes, source, or its model name | The cell |
| Battery pack | Pack name or notes | The battery lab |
| Instrument | Name or notes. A picture is shown when one is saved | The instrument |
| Project | Name, summary, or notes | The project |
| Location | Name or description | Inventory filtered to that location |
| Item | Label, serial number, or notes | The linked part, or inventory |

Examples: `STM32`, `0603`, `18650`, `YR1035`, `EXAMPLE-35E`.

Each list page still has its own filter box. Those filters search only that page. The catalog page also has a separate specification form (attribute, operator, value) for one or two numeric or text fields. The navigation box is the one that accepts a written requirement.

## Specification search

A requirement is recognized when the text contains a number with a unit, or a resistor shorthand such as `10k`. The part must satisfy every number in the phrase. A part with that rating left blank does not match: the search will not guess.

### Which rating is used

| You write | Compared with | Default rule |
| --- | --- | --- |
| Volts on a transistor, MOSFET, diode, capacitor, or resistor | Collector–emitter breakdown (`V_CEO`), drain–source voltage (`V_DS`), reverse voltage (`V_R`), rated voltage, or maximum working voltage | The part’s rating is **at least** the number |
| Volts on a comparator, op-amp, logic IC, microcontroller, regulator, or gate driver, or the words supply / VCC / VDD / питание | Minimum and maximum supply voltage | The requested voltage must lie **inside** the supply range |
| Volts on a zener | Zener voltage `V_Z` | Within about 2% |
| Amps | Continuous collector, drain, or average forward current. Peak, surge, leakage, and supply current are ignored | **At least** |
| Ohms, or `10k` / `10к` / `1M` | The resistance value, not TCR, DCR, or ESR | Within about 2% |
| Farads (`100nF`, `10мкФ`) | Capacitance, not parasitic pin capacitances | Within about 2% |
| Watts | Rated power or power dissipation, not peak pulse power | **At least** |

`V_CE(sat)`, `V_EBO`, offset voltage, and forward drop are not used for a voltage requirement. A 100 V request therefore uses `V_CEO`, not the base–emitter limit.

### Words that change the comparison

Written just before the number, in English or Russian:

- at least, minimum, не менее, минимум, хотя бы, `>=` — rating must be greater than or equal
- at most, maximum, не более, не больше, `<=` — rating must be less than or equal

“Минимум” applies to each number that follows it within a few words, so `минимум 100В и 10А` raises both limits.

`только в наличии`, `in stock only`, or `on hand only` hides catalog parts you do not currently hold. Without those words, parts on the shelf are listed first and labeled **On hand**, with the quantity. Other matches are labeled **Catalog** and say `not in stock`.

### Categories

These words select a category. English and Russian both work. A more specific word wins: `NPN` does not also search PNP, and `Schottky` does not also search ordinary rectifiers.

| Words | Category |
| --- | --- |
| NPN, НПН | BJTs (NPN) |
| PNP, ПНП | BJTs (PNP) |
| transistor, транзистор, BJT, with no polarity | NPN and PNP |
| NMOS, N-channel, N-канальный | MOSFETs (N-channel) |
| PMOS, P-channel, P-канальный | MOSFETs (P-channel) |
| resistor, резистор | Resistors |
| comparator, компаратор | Comparators |
| op-amp, операционный, ОУ | Op-amps |
| capacitor, конденсатор | Ceramic, electrolytic, and tantalum |
| ceramic, MLCC, керамический | Ceramic capacitors (MLCC) only |
| электролит | Electrolytic capacitors only |
| тантал | Tantalum capacitors only |
| diode, диод | Rectifier diodes |
| Schottky, шоттки | Schottky diodes |
| zener, стабилитрон | Zener diodes |
| LED, светодиод | LEDs |
| inductor, дроссель, индуктор | Inductors |
| MCU, микроконтроллер | Microcontrollers |

A number with no category searches every active part that has the matching rating filled in.

### Units

Spaces are optional. A comma or a dot may be the decimal mark.

- Voltage: `100V`, `100В`, `100 вольт`, `3.3V`, `100mV`
- Current: `10A`, `10А`, `500mA`, `500мА`
- Resistance: `10 кОм`, `10kohm`, `10Ω`, `4.7k`, `10k`, `1M` (megaohm). A lone `10k` means 10 kΩ
- Capacitance: `100nF`, `0.1uF`, `10мкФ`, `100пФ`
- Power: `0.25W`, `250 мВт`

### Examples

`NPN 100V 10A`

NPN transistors whose `V_CEO` is at least 100 V and whose continuous collector current is at least 10 A.

`транзистор NPN на минимум 100В и 10А`

The same requirement.

`PNP at most 200mA`

PNP transistors whose continuous collector current is 200 mA or less. No voltage limit.

`N-channel 60V 5A`

N-channel MOSFETs with `V_DS` at least 60 V and continuous drain current at least 5 A.

`компаратор 5В`

Comparators whose supply range includes 5 V. A part specified as 2 V to 36 V matches. A part specified as 1.8 V to 5.5 V matches. A part whose supply fields are empty does not.

`op-amp supply 3.3V`

Op-amps that can run from 3.3 V.

`резистор 10 кОм`

Resistors whose resistance is within about 2% of 10 kΩ. `resistor 10k` is the same search.

`резистор 10k минимум 0.25W`

10 kΩ resistors rated for at least 0.25 W.

`100nF 50V`

Capacitors of about 100 nF with a rated voltage of at least 50 V, in any capacitor category.

`керамический конденсатор 100нФ`

The same capacitance, ceramic only.

`стабилитрон 5.1В`

Zener diodes whose `V_Z` is about 5.1 V.

`Schottky 40V 1A`

Schottky diodes with reverse voltage at least 40 V and average forward current at least 1 A.

`MCU 3.3V`

Microcontrollers whose supply range includes 3.3 V.

`диод 1000V in stock only`

Rectifier diodes rated for at least 1000 V that have a stock quantity above zero.

## What this search does not do

It does not match gain, tolerance, dielectric, package, pin capacitance, thermal resistance, or a free-text sentence such as “low noise audio op-amp”. Package and manufacturer text still work as ordinary name search: `SOT-23`, `Infineon`.

It does not search battery test numbers. A cell is found by its code or by the battery model name, not by measured capacity.

## Parametric finder

`/finder` is the form for comparing many parts at once.

1. Tick one or more types. The ratings for those types appear immediately, including shared fields such as temperature and RoHS. Each number has a minimum and a maximum; leave either side blank for an open range. Enums and yes/no fields match exactly. Other text fields match when the stored text contains what you typed.
2. Under Packages, tick every footprint that is acceptable. A part matches when its package is one of the ticked names. Leave them all clear to allow any package.
3. Text, manufacturer, package, stock, and archived apply together with the ratings. A part or battery with a required rating left blank does not match. Tick **Battery models** or **Battery cells** to search the battery lab with nominal voltage, capacity, charge and discharge limits, and any extra battery specifications. **Form factors** and **Chemistries** then appear as tick lists, the same way packages do. Leave a list clear to allow any value. They stay hidden until a battery option is ticked.
4. The result is one row per component. A characteristic column is omitted when every visible row is blank in that column. Name, type, and quantity on hand stay.
5. Sort from the Sort menu, then search again, or click a column heading. Clicking a numeric heading switches between highest first and lowest first. Parts with that rating blank stay at the bottom. Under **Columns in the table**, untick any characteristic, manufacturer, part number, type, or stock quantity that should stay out of the comparison, then search again. The part name always stays.
6. Download the table as CSV, JSON, or PDF. Choose **Results only** or **Results and search conditions**. The file uses the same columns and sort order as the table on screen. CSV and JSON keep the original characters. PDF uses a standard Latin font, so letters outside that set are replaced.

Example: tick BJTs (NPN), set V_CEO min to 100 and collector current min to 1, stock to In stock, sort by collector current highest first.

