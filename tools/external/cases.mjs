const chart = (title, unit, names, values, [min, max, step], format) => ({
  title, unit, labels: names.split('|'), values, min, max, step, format,
});

// The index within each kind assigns the split before rendering.
export const designs = {
  chartjs: {
    vbar: [
      chart('Classroom basil seedlings', 'Seedlings', 'Red pot|Blue pot|Green pot|Clay pot', [14, 25, 7, 33], [0, 40, 10]),
      chart('Weekly library loans', 'Books', 'Mon|Tue|Wed|Thu|Fri|Sat', [32, 47, 26, 51, 63, 38], [0, 80, 20]),
      chart('Change in air temperature at noon', '°C', 'North|East|South|West|Hill', [-3.2, 4.1, 1.8, -1.2, 6.1], [-6, 8, 2]),
      chart('Fraction of seeds germinated', 'Germination', 'Pea|Bean|Lentil|Radish|Oat', [.78, .62, .91, .55, .72], [0, 1, .2], 'percent'),
    ],
    hbar: [
      chart('Water stored by district', 'Litres', 'North Basin|Green Valley|South Ridge|Old Station', [2400, 4100, 1300, 3200], [0, 5000, 1000], 'group'),
      chart('Drama festival audiences', 'People', 'Lakeside Theatre|Civic Arts Centre|School Auditorium', [85, 120, 67], [0, 150, 30]),
      chart('Balance changes for clubs', 'Dollars', 'Music|Robotics|History|Debate|Film', [35, -48, 62, -21, 14], [-60, 80, 20]),
      chart('Mean shoot length by tray', 'cm', '101|102|103|104|105|106', [2.5, 4.25, 6.75, 5.15, 8.5, 3.7], [0, 10, 2]),
    ],
    line: [
      chart('Height of water in a beaker', 'cm', '1|2|3|4|5|6|7', [2, 3.7, 3, 5.4, 5.8, 7.5, 9], [0, 10, 2]),
      chart('After-school attendance', 'Students', 'Sep|Oct|Nov|Dec|Jan|Feb|Mar|Apr', [22, 35, 31, 47, 39, 50, 44, 59], [0, 70, 10]),
      chart('Solar panel output at noon', 'Watts', 'Mon|Tue|Wed|Thu|Fri|Sat|Sun', [105, 125, 75, 180, 150, 195, 130], [0, 250, 50]),
      chart('Temperature during a cold spell', '°C', 'Dawn|Morning|Noon|Evening|Night', [-4, -1, 3, 1, -2], [-6, 6, 2]),
    ],
    reject: ['grouped', 'pie', 'log', 'hidden-ticks'],
  },
  vega: {
    vbar: [
      chart('Recycled paper by classroom', 'kg', '6A|6B|6C|7A|7B|7C|8A|8B', [18, 27, 14, 36, 22, 33, 42, 29], [0, 50, 10]),
      chart('Observed birds at the pond', 'Sightings', 'Heron|Duck|Robin|Gull|Swan', [3, 28, 18, 20, 8], [0, 35, 5]),
      chart('Viscosity of diluted syrup', 'Pa s', 'Pure|Mix A|Mix B|Mix C|Mix D|Water', [8.1, 6.7, 4.4, 2.8, 1.3, .3], [0, 10, 2]),
      chart('Greenhouse temperature differences', '°C', 'Glass|Plastic|Shade|Open', [2.7, 1.9, -.8, -2.3], [-3, 4, 1]),
    ],
    hbar: [
      chart('Travel to school', 'Share of students', 'Walking|Bicycle|School bus|Family car', [.34, .14, .38, .12], [0, .5, .1], 'percent'),
      chart('Wetland restoration plots', 'Square metres', 'Eastern Reed Beds|Western Footpath|Little Willow Marsh|South Oxbow', [3800, 2900, 4600, 5100], [0, 6000, 1000], 'group'),
      chart('Change in nest counts', 'Nests', 'Beach|Cliffs|Marsh|Field|Woods|Park', [-5, 11, 7, -9, 14, -2], [-15, 20, 5]),
      chart('Time to dissolve a tablet', 'Seconds', 'Cold|Cool|Warm|Hot', [86, 67, 44, 32], [0, 100, 20]),
    ],
    line: [
      chart('Starch remaining in a reaction', 'mg', '0|2|4|6|8|10|12|14|16|18|20|22|24|26', [73, 65, 58, 51, 43, 38, 33, 27, 25, 21, 15, 12, 9, 5], [0, 80, 20]),
      chart('Campus garden watering', 'Litres', 'May|Jun|Jul|Aug|Sep|Oct', [1210, 2150, 2780, 2490, 1460, 820], [0, 3000, 500], 'group'),
      chart('Distance of a rolling trolley', 'Metres', 'Start|A|B|C|D|End', [0, 1.25, 2.8, 3.5, 5.65, 7.15], [0, 8, 2]),
      chart('Daily quiz completion', 'Completion', 'Mon|Tue|Wed|Thu|Fri', [.75, .69, .8, .91, .84], [.5, 1, .1], 'percent'),
    ],
    reject: ['stacked', 'scatter', 'dual-axis', 'hidden-ticks'],
  },
  echarts: {
    vbar: [
      chart('Tadpoles counted in pond samples', 'Tadpoles', 'Pond A|Pond B|Pond C|Pond D|Pond E', [28, 19, 34, 49, 41], [0, 60, 10]),
      chart('Plant mass after four weeks', 'Grams', 'Control|Compost|Sand|Loam|Clay', [8.2, 19.7, 4.3, 16.1, 12.6], [0, 25, 5]),
      chart('Average wind speed by station', 'km/h', 'Main campus|River bridge|Sports field|Glacier hut', [6, 17, 22, 35], [0, 40, 10]),
      chart('Population of moth colonies', 'Moths', 'Site A|Site B|Site C|Site D|Site E|Site F', [1900, 2200, 4300, 3800, 2750, 1100], [0, 5000, 1000], 'group'),
    ],
    hbar: [
      chart('Growth in a salt solution', 'cm', 'Zero|Low|Medium|High', [4.1, 2.9, .6, -1.8], [-4, 6, 2]),
      chart('Energy from a school wind turbine', 'kWh', 'Jan|Feb|Mar|Apr|May', [310, 380, 280, 270, 165], [0, 500, 100]),
      chart('Museum visits by school group', 'Visitors', 'Upper Primary|Middle School|Secondary School|Evening Classes', [66, 89, 112, 32], [0, 120, 20]),
      chart('Share of metals recovered', 'Recovery', 'Iron|Copper|Tin|Aluminium|Zinc', [.86, .58, .71, .45, .66], [0, 1, .2], 'percent'),
    ],
    line: [
      chart('Cooling of a cup of tea', '°C', '0|5|10|15|20|25|30|35|40', [86, 78, 69, 60, 55, 48, 44, 41, 38], [20, 100, 20]),
      chart('Mass change after drying', 'Grams', 'A|B|C|D|E|F', [1.3, .6, -.6, -.9, -1.7, -2.1], [-3, 2, 1]),
      chart('Cumulative book fair sales', 'Dollars', 'Mon|Tue|Wed|Thu|Fri', [420, 1130, 1920, 2430, 2890], [0, 3000, 500], 'group'),
      chart('Tide height during the day', 'Metres', '07:00|09:00|11:00|13:00|15:00|17:00', [1.1, 2.5, 3.2, 2.9, 1.8, .9], [0, 4, 1]),
    ],
    reject: ['pie', 'grouped', 'hidden-ticks', 'stacked'],
  },
  plotly: {
    vbar: [
      chart('Lab reports submitted', 'Reports', 'Group A|Group B|Group C|Group D|Group E', [15, 26, 17, 33, 23], [0, 40, 10]),
      chart('pH of household liquids', 'pH', 'Vinegar|Lemon juice|Milk|Tap water|Soap', [2.6, 2.2, 6.4, 7.2, 9.6], [0, 12, 2]),
      chart('Accumulated rainfall by region', 'mm', 'North Coast|Central Hills|Eastern Plateau|Western Coast', [1120, 1890, 630, 2350], [0, 2500, 500], 'group'),
      chart('Change in the number of insects', 'Insects', 'Field|Wood|Pond|Orchard|Dunes', [-17, 24, 11, -31, 34], [-40, 40, 10]),
    ],
    hbar: [
      chart('Mean daily milk yield', 'Litres', 'Barn A|Barn B|Barn C|Barn D', [6.8, 5.3, 7.9, 8.1], [0, 10, 2]),
      chart('Energy sources in a model city', 'Share', 'Solar|Wind|Water|Gas', [.3, .2, .1, .4], [0, .5, .1], 'percent'),
      chart('Materials collected at the school fair', 'kg', 'Broken electronics|Cardboard boxes|Glass bottles|Steel cans|Mixed paper', [17, 72, 35, 24, 59], [0, 90, 15]),
      chart('Seed weights by group', 'mg', '101|102|103|104|105|106|107', [121, 154, 134, 106, 179, 92, 160], [0, 200, 40]),
    ],
    line: [
      chart('Sound levels along a corridor', 'dB', 'Door|Bench|Corner|Stairs|Exit', [54, 37, 71, 62, 46], [20, 80, 10]),
      chart('Glacier surface elevation change', 'Metres', '2018|2019|2020|2021|2022|2023|2024', [.9, .4, 0, -.2, -1.2, -1.8, -2.3], [-3, 2, 1]),
      chart('Visitors to the science exhibition', 'People', 'Feb|Mar|Apr|May|Jun|Jul', [1280, 2410, 3990, 2710, 4980, 3310], [0, 6000, 1000], 'group'),
      chart('Battery remaining in the experiment', 'Charge', '0|1|2|3|4|5|6|7', [.93, .86, .73, .67, .54, .48, .33, .29], [0, 1, .2], 'percent'),
    ],
    reject: ['log', 'dual-axis', 'scatter', 'pie'],
  },
};

const rejected = {
  grouped: 'grouped bars with two series',
  stacked: 'stacked bars with two series',
  log: 'logarithmic value axis',
  'dual-axis': 'two independent value axes',
  pie: 'pie chart',
  scatter: 'unconnected scatter points',
  'hidden-ticks': 'numeric axis labels hidden',
};

export const tools = Object.keys(designs);
export const cases = tools.flatMap((tool, toolIndex) => Object.entries(designs[tool]).flatMap(
  ([kind, specs], kindIndex) => specs.map((input, i) => {
    const id = `${tool}-${kind}-0${i + 1}`;
    const variant = (i + toolIndex + kindIndex) % 4;
    const style = [
      { width: 710, height: 460, dpi: 1 },
      { width: 470, height: 330, dpi: 1, noGrid: true },
      { width: 720, height: 450, dpi: 2, border: true },
      { width: 740, height: 470, dpi: 1, jpeg: true, valuesOnBars: true },
    ][variant];
    const spec = kind === 'reject' ? {
      ...chart(
        'Field survey: ' + ['Pond A', 'Pond B', 'Pond C', 'Pond D'][i],
        'Observations', 'A|B|C|D|E', [5, 12, 30, 21, 37], [0, 50, 10],
      ),
      reject: input,
    } : input;
    return {
      ...spec, ...style, tool, id, kind, split: i % 2 === 0 ? 'dev' : 'held-out',
      file: `${id}.${style.jpeg ? 'jpg' : 'png'}`,
      why: rejected[spec.reject],
    };
  }),
));
