declare module 'plotly.js-dist-min' {
  import type * as PlotlyTypes from 'plotly.js';

  const PlotlyMin: {
    react: (
      root: PlotlyTypes.Root,
      data: PlotlyTypes.Data[],
      layout?: Partial<PlotlyTypes.Layout>,
      config?: Partial<PlotlyTypes.Config>
    ) => Promise<PlotlyTypes.PlotlyHTMLElement>;
    relayout: (
      root: PlotlyTypes.Root,
      layout: Partial<PlotlyTypes.Layout> | Record<string, unknown>
    ) => Promise<PlotlyTypes.PlotlyHTMLElement>;
    purge: (root: PlotlyTypes.Root) => void;
    Plots: {
      resize: (root: PlotlyTypes.Root) => Promise<PlotlyTypes.PlotlyHTMLElement>;
    };
  };

  export default PlotlyMin;
}
