import canalImg from '../../assets/images/farmland_canal_concrete_1797406829749.jpg';
import dripImg from '../../assets/images/farmland_drip_irrigation_1797406829906.jpg';
import roadImg from '../../assets/images/farmland_field_road_1797406830388.jpg';
import defectImg from '../../assets/images/farmland_quality_defect_1797406831316.jpg';
import droneImg from '../../assets/images/farmland_drone_site_1797406831258.jpg';

export const EXPO_MEDIA = {
  canal: canalImg,
  drip: dripImg,
  road: roadImg,
  defect: defectImg,
  drone: droneImg,
};

export function resolveExpoMedia(key) {
  return EXPO_MEDIA[key] || droneImg;
}
