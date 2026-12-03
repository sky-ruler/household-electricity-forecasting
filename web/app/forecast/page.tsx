import { loadFeatures, loadForecastTest, loadGallery, loadViva } from "@/lib/data/loader";
import { ForecastLab } from "@/components/ForecastLab";
import { GalleryViva } from "@/components/GalleryViva";

export default function ForecastPage() {
  const forecast = loadForecastTest();
  const features = loadFeatures();
  const gallery = loadGallery();
  const viva = loadViva();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1rem" }}>
      <ForecastLab forecast={forecast} features={features} />
      <GalleryViva gallery={gallery} viva={viva} />
    </div>
  );
}
