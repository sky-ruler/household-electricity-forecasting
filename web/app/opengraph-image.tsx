import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B0D10",
          color: "#F3F4F6",
          padding: "56px 64px",
          border: "2px solid #1E2530",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: 22, color: "#F59E0B" }}>
            GROUP G.N-9 · PROJECT 9
          </div>
          <div style={{ fontSize: 20, color: "#9CA3AF" }}>UCI DATASET ID 235 · 2,075,259 ROWS</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.12, maxWidth: "960px" }}>
            Household Electricity Consumption Prediction
          </div>
          <div style={{ fontSize: 26, color: "#9CA3AF", maxWidth: "900px" }}>
            Leakage-free regression & chronological time-series forecasting with live FastAPI inference.
          </div>
        </div>

        <div style={{ display: "flex", gap: "28px" }}>
          <div style={{ display: "flex", flexDirection: "column", padding: "18px 24px", borderRadius: "10px", backgroundColor: "#12161C", border: "1px solid #1E2530" }}>
            <div style={{ fontSize: 16, color: "#9CA3AF" }}>ANY-DAY/TIME R²</div>
            <div style={{ fontSize: 38, fontWeight: 700, color: "#10B981" }}>88.13%</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", padding: "18px 24px", borderRadius: "10px", backgroundColor: "#12161C", border: "1px solid #1E2530" }}>
            <div style={{ fontSize: 16, color: "#9CA3AF" }}>WITHIN ±0.25 kW</div>
            <div style={{ fontSize: 38, fontWeight: 700, color: "#F59E0B" }}>81.8%</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", padding: "18px 24px", borderRadius: "10px", backgroundColor: "#12161C", border: "1px solid #1E2530" }}>
            <div style={{ fontSize: 16, color: "#9CA3AF" }}>1H-AHEAD RMSE</div>
            <div style={{ fontSize: 38, fontWeight: 700, color: "#F3F4F6" }}>0.444 kW</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
