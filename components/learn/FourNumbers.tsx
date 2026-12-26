/**
 * The four numbers card.
 *
 * Both bands come from one published table so the two columns are directly
 * comparable: Whiteflash publish GIA's Excellent ranges beside the narrower
 * ranges their A CUT ABOVE stones must meet. Nothing here is calculated or
 * inferred; the bars are those two ranges drawn on a shared axis.
 *
 * Source: whiteflash.com/a-cut-above-diamonds/specifications-and-qualifications
 */

type Row = {
  label: string;
  unit: string;
  axis: [number, number];
  gia: [number, number];
  trade: [number, number];
  giaText: string;
  tradeText: string;
};

const ROWS: Row[] = [
  {
    label: "Table",
    unit: "%",
    axis: [48, 66],
    gia: [52, 62],
    trade: [53, 58],
    giaText: "52–62%",
    tradeText: "53–58%",
  },
  {
    label: "Total depth",
    unit: "%",
    axis: [56, 66],
    gia: [58.6, 64.1],
    trade: [59.5, 62],
    giaText: "58.6–64.1%",
    tradeText: "59.5–62%",
  },
  {
    label: "Crown angle",
    unit: "°",
    axis: [30, 38],
    gia: [31.5, 36.5],
    trade: [34, 35],
    giaText: "31.5–36.5°",
    tradeText: "34–35°",
  },
  {
    label: "Pavilion angle",
    unit: "°",
    axis: [40, 42.5],
    gia: [40.6, 41.8],
    trade: [40.5, 41],
    giaText: "40.6–41.8°",
    tradeText: "40.5–41°",
  },
];

function band(value: [number, number], axis: [number, number]) {
  const span = axis[1] - axis[0];
  return {
    left: `${((value[0] - axis[0]) / span) * 100}%`,
    width: `${((value[1] - value[0]) / span) * 100}%`,
  };
}

export default function FourNumbers() {
  return (
    <section className="card" aria-labelledby="card-heading">
      <div className="card-head">
        <p className="card-eyebrow">The four numbers</p>
        <h2 id="card-heading" className="serif">
          The grade is a window. These are the numbers inside it.
        </h2>
      </div>

      <div className="card-legend" aria-hidden="true">
        <span className="key key-gia" /> GIA Excellent
        <span className="key key-trade" /> A CUT ABOVE target
      </div>

      <ul className="card-rows">
        {ROWS.map((row) => (
          <li key={row.label}>
            <div className="card-row-head">
              <span className="card-label">{row.label}</span>
              <span className="card-nums">
                <span className="num-gia">{row.giaText}</span>
                <span className="num-trade">{row.tradeText}</span>
              </span>
            </div>
            <div className="card-track">
              <span className="band-gia" style={band(row.gia, row.axis)} />
              <span className="band-trade" style={band(row.trade, row.axis)} />
            </div>
          </li>
        ))}
      </ul>

      <p className="card-foot">
        Ranges as published by Whiteflash, who list GIA&rsquo;s Excellent bands beside the narrower
        proportions their A CUT ABOVE stones must meet. The pavilion target dips 0.1&deg; below GIA&rsquo;s
        lower bound; the other three sit inside it.
        <span className="card-mark">shewah.co/learn</span>
      </p>
    </section>
  );
}
