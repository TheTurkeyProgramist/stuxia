import styled, { keyframes } from "styled-components";

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
// &&& — сильніше за вкладені правила батьків (як раніше інлайн-стиль)
export const TimerList = styled.div`
  &&& {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px;
    margin-top: 10px;
  }
`;
export const TimerCard = styled.div`
  &&& {
    background: rgba(0,0,0,0.4);
    color: #00eaff;
    padding: 8px;
    border-radius: 5px;
    font-size: 12px;
    font-weight: bold;
    text-align: center;
  }
`;
export const ScaleClip = styled.div`
  &&& {
    min-height: 0;
    overflow: hidden;
    margin: 0 -12px;
    padding: 0 12px;
  }
`;
export const ScaleTicks = styled.div`
  &&& {
    position: relative;
    height: 14px;
    margin-top: 2px;
  }
`;
export const ScaleRow = styled.div`
  &&& {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 24px;
    padding: 6px 52px 0 12px;
  }
`;
export const ChartActions = styled.div`
  &&& {
    display: flex;
    gap: 2px;
    align-items: center;
    flex-shrink: 0;
  }
`;
export const PickerBackdrop = styled.button`
  &&& {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: none;
    background: transparent;
    cursor: pointer;
  }
`;
export const LegendIconBtn = styled.button`
  &&& {
    display: inline-flex;
    align-items: center;
    padding: 0 8px;
    border: none;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 14px;
  }
`;
export const LegendSelect = styled.select`
  &&& {
    field-sizing: content;
    max-width: 100%;
    text-align: center;
    padding: 0 4px;
    border: none;
    background: transparent;
    color: inherit;
    font-size: inherit;
    font-weight: bold;
    cursor: pointer;
    outline: none;
  }
`;
export const LegendIcon = styled.span`
  &&& {
    display: inline-flex;
    align-items: center;
    font-size: 14px;
  }
`;
export const ChartToolsMiddle = styled.div`
  &&& {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
    flex: 1 1 0;
    min-width: min-content;
  }
`;
export const ChartFrame = styled.div.attrs({ "data-chart-frame": "" })`
  position: relative;
  width: 100%;
`;
// Нерухома вісь: сюди axisStripPlugin копіює край графіка
export const AxisStrip = styled.canvas`
  position: absolute;
  top: 0;
  left: 0;
  width: 50px;
`;
export const CityNameEdit = styled.div`
  &&& {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }
`;
export const CityTitle = styled.h3`
  &&& {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    cursor: pointer;
    user-select: none;
  }
`;
export const NowTilesBtn = styled.button`
  &&& {
    background: none;
    border: none;
    padding: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
`;
export const TabRow = styled.div`
  &&& {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
    margin-top: 2px;
  }
`;
export const ResetLink = styled.button`
  &&& {
    background: none;
    border: none;
    padding: 0;
    color: var(--brand-ice);
    text-decoration: underline;
    cursor: pointer;
    font: inherit;
  }
`;
export const TabIcon = styled.span`
  &&& {
    display: inline-flex;
    font-size: 18px;
    line-height: 1;
  }
`;
export const TabLabel = styled.span`
  &&& {
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.2;
  }
`;
export const SpreadHint = styled.span`
  &&& {
    margin-left: 4px;
    font-size: 11px;
    font-weight: 500;
    color: #9aa4b2;
    cursor: help;
  }
`;
export const ChartTabs = styled.div`
  &&& {
    display: flex;
    align-items: stretch;
    margin-left: auto;
  }
`;
export const DailyPane = styled.div`
  &&& {
    flex: 0 0 calc(100% - 56px);
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
`;
export const ChartToolbar = styled.div`
  &&& {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 6px;
  }
`;
export const SpreadNote = styled.span`
  &&& {
    margin-left: 4px;
    font-size: 0.75em;
    font-weight: 500;
    color: #9aa4b2;
  }
`;
