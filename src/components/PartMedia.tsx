import { useEffect, useState } from 'react';
import type { ImageKey } from '../types';

export const HERO_IMAGE_SRC = '/src/assets/images/hero_workstation_parts_1797855731505.jpg';
export const APP_BG_SETUP_SRC = '/assets/aistudio/image_ee2164a7.png';

const PART_IMAGE_MAP: Record<ImageKey, string> = {
  laptop_ultrabook: '/src/assets/images/part_laptop_ultrabook_1797856246062.jpg',
  laptop_gaming: '/src/assets/images/part_laptop_gaming_1797856246851.jpg',
  laptop_workstation: '/src/assets/images/part_laptop_workstation_1797856247143.jpg',
  laptop_convertible: '/src/assets/images/part_laptop_convertible_1797856246766.jpg',
  laptop_macbook: '/src/assets/images/part_laptop_macbook_1797856931226.jpg',
  laptop_hp: '/src/assets/images/part_laptop_hp_1797856932727.jpg',
  laptop_dell: '/src/assets/images/part_laptop_dell_1797856933190.jpg',
  laptop_acer: '/src/assets/images/part_laptop_acer_1797856932437.jpg',
  desktop: '/src/assets/images/part_desktop_tower_1797856248329.jpg',
  desktop_mini: '/src/assets/images/part_desktop_mini_1797856933435.jpg',
  monitor: '/src/assets/images/part_monitor_adtech_1797860088769.jpg',
  phone_iphone: '/src/assets/images/part_phone_iphone_1797868527940.jpg',
  phone_samsung: '/src/assets/images/part_phone_samsung_s10_1797882659095.jpg',
  phone_tecno: '/src/assets/images/part_phone_tecno_1797868528792.jpg',
  phone_itel: '/src/assets/images/part_phone_itel_1797868528911.jpg',
  phone_redmi: '/src/assets/images/part_phone_redmi_1797868529209.jpg',
  audio_zealot: '/src/assets/images/part_audio_zealot_speaker_1797883152796.jpg',
  audio_speaker: '/src/assets/images/part_audio_jbl_speaker_1797883153771.jpg',
  audio_earpod: '/src/assets/images/part_audio_earpods_1797883154103.jpg',
  audio_headset: '/src/assets/images/part_audio_bt_headphones_1797883154843.jpg',
  printer_laser: '/src/assets/images/part_printer_laser_1797856932749.jpg',
  printer_inkjet: '/src/assets/images/part_printer_inkjet_1797856933003.jpg',
  flash_drive: '/src/assets/images/part_flash_drive_1797856933767.jpg',
  mouse: '/src/assets/images/part_mouse_wireless_1797856246220.jpg',
  gpu: '/src/assets/images/part_gpu_card_1797855732336.jpg',
  cpu: '/src/assets/images/part_cpu_processor_1797855732271.jpg',
  motherboard: '/src/assets/images/part_motherboard_atx_1797855732882.jpg',
  memory: '/src/assets/images/part_ddr5_memory_1797855731664.jpg',
  storage: '/src/assets/images/part_nvme_ssd_1797855733217.jpg',
  psu: '/src/assets/images/part_psu_modular_1797856524170.jpg',
  cooling: '/src/assets/images/part_cooler_dual_tower_1797856522704.jpg',
  case: '/src/assets/images/part_case_mesh_tower_1797856524334.jpg',
};

const BUSINESS_LAPTOP_IMG = '/src/assets/images/part_laptop_business_1797856522699.jpg';
const ESPORTS_MOUSE_IMG = '/src/assets/images/part_mouse_esports_1797856525673.jpg';
const MACBOOK_PRO_IMG = '/src/assets/images/part_laptop_macbook_pro_1797856951645.jpg';
const ACER_GAMING_IMG = '/src/assets/images/part_laptop_acer_gaming_1797856952038.jpg';
const FLASH_HIGHSPEED_IMG = '/src/assets/images/part_flash_highspeed_1797856952367.jpg';
const FLASH_4IN1_1TB_IMG = '/assets/aistudio/image_22ef14ae.png';
const GAMING_MONITOR_IMG = '/src/assets/images/part_monitor_gaming_1797860092171.jpg';
const CURVED_MONITOR_IMG = '/assets/aistudio/image_ee2164a7.png';
const MONITOR_HP_OFFICE_IMG = '/src/assets/images/part_monitor_hp_office_1797882334818.jpg';
const MONITOR_DELL_IMG = '/src/assets/images/part_monitor_dell_ultrasharp_1797882335275.jpg';
const MONITOR_LG_IMG = '/src/assets/images/part_monitor_lg_4k_1797882333100.jpg';
const MONITOR_SAMSUNG_CURVED_IMG = '/src/assets/images/part_monitor_samsung_curved_1797882333628.jpg';
const MONITOR_ASUS_IMG = '/src/assets/images/part_monitor_asus_proart_1797882335207.jpg';
const MONITOR_ACER_BUDGET_IMG = '/src/assets/images/part_monitor_acer_budget_1797882334984.jpg';
const MONITOR_HISENSE_OFFICE_IMG = '/src/assets/images/part_monitor_hisense_office_1797882335483.jpg';
const IPHONE_PRO_IMG = '/src/assets/images/part_phone_iphone_pro_1797868532448.jpg';
const SAMSUNG_S8_IMG = '/src/assets/images/part_phone_samsung_s8_1797882659646.jpg';
const SAMSUNG_S9_IMG = '/src/assets/images/part_phone_samsung_s9_1797882659561.jpg';
const SAMSUNG_S10E_IMG = '/src/assets/images/part_phone_samsung_s10e_1797882658320.jpg';
const SAMSUNG_S22_IMG = '/src/assets/images/part_phone_samsung_s22_1797882660660.jpg';
const SAMSUNG_ULTRA_IMG = '/src/assets/images/part_phone_samsung_ultra_1797882674881.jpg';
const SAMSUNG_FOLD_IMG = '/src/assets/images/part_phone_samsung_fold_1797882660119.jpg';
const ZEALOT_BOOMBOX_IMG = '/src/assets/images/part_audio_zealot_boombox_1797883153344.jpg';
const EARBUDS_BLACK_IMG = '/src/assets/images/part_audio_earbuds_black_1797883154512.jpg';

export const STUDIO_PHOTO_OPTIONS: { key: ImageKey; label: string; src: string }[] = [
  { key: 'laptop_hp', label: 'HP Laptop', src: PART_IMAGE_MAP.laptop_hp },
  { key: 'laptop_dell', label: 'Dell Laptop', src: PART_IMAGE_MAP.laptop_dell },
  { key: 'laptop_macbook', label: 'MacBook', src: PART_IMAGE_MAP.laptop_macbook },
  { key: 'laptop_acer', label: 'Acer Laptop', src: PART_IMAGE_MAP.laptop_acer },
  { key: 'laptop_ultrabook', label: 'Ultrabook', src: PART_IMAGE_MAP.laptop_ultrabook },
  { key: 'laptop_gaming', label: 'Gaming Laptop', src: PART_IMAGE_MAP.laptop_gaming },
  { key: 'laptop_workstation', label: 'Workstation', src: PART_IMAGE_MAP.laptop_workstation },
  { key: 'laptop_convertible', label: '2-in-1', src: PART_IMAGE_MAP.laptop_convertible },
  { key: 'desktop', label: 'Desktop Tower', src: PART_IMAGE_MAP.desktop },
  { key: 'desktop_mini', label: 'Mini Desktop', src: PART_IMAGE_MAP.desktop_mini },
  { key: 'monitor', label: 'Monitor', src: PART_IMAGE_MAP.monitor },
  { key: 'phone_iphone', label: 'iPhone', src: PART_IMAGE_MAP.phone_iphone },
  { key: 'phone_samsung', label: 'Samsung', src: PART_IMAGE_MAP.phone_samsung },
  { key: 'phone_tecno', label: 'Tecno', src: PART_IMAGE_MAP.phone_tecno },
  { key: 'phone_itel', label: 'Itel', src: PART_IMAGE_MAP.phone_itel },
  { key: 'phone_redmi', label: 'Redmi', src: PART_IMAGE_MAP.phone_redmi },
  { key: 'audio_zealot', label: 'Zealot Speaker', src: PART_IMAGE_MAP.audio_zealot },
  { key: 'audio_speaker', label: 'BT Speaker', src: PART_IMAGE_MAP.audio_speaker },
  { key: 'audio_earpod', label: 'EarPods', src: PART_IMAGE_MAP.audio_earpod },
  { key: 'audio_headset', label: 'BT Headset', src: PART_IMAGE_MAP.audio_headset },
  { key: 'printer_laser', label: 'Laser Printer', src: PART_IMAGE_MAP.printer_laser },
  { key: 'printer_inkjet', label: 'InkTank Printer', src: PART_IMAGE_MAP.printer_inkjet },
  { key: 'flash_drive', label: 'Flash Drive', src: PART_IMAGE_MAP.flash_drive },
  { key: 'mouse', label: 'Wireless Mouse', src: PART_IMAGE_MAP.mouse },
  { key: 'gpu', label: 'GPU Card', src: PART_IMAGE_MAP.gpu },
  { key: 'cpu', label: 'CPU Chip', src: PART_IMAGE_MAP.cpu },
  { key: 'motherboard', label: 'Motherboard', src: PART_IMAGE_MAP.motherboard },
  { key: 'memory', label: 'DDR5 RAM', src: PART_IMAGE_MAP.memory },
  { key: 'storage', label: 'NVMe SSD', src: PART_IMAGE_MAP.storage },
  { key: 'psu', label: 'Power Supply', src: PART_IMAGE_MAP.psu },
  { key: 'cooling', label: 'CPU Cooler', src: PART_IMAGE_MAP.cooling },
  { key: 'case', label: 'PC Case', src: PART_IMAGE_MAP.case },
];

export function resolvePartImageSrc(imageKey: ImageKey, alt: string): string {
  const lower = alt.toLowerCase();
  if (imageKey === 'laptop_ultrabook' && (lower.includes('thinkpad') || lower.includes('business'))) {
    return BUSINESS_LAPTOP_IMG;
  }
  if (imageKey === 'laptop_macbook' && (lower.includes('pro') || lower.includes('studio'))) {
    return MACBOOK_PRO_IMG;
  }
  if (imageKey === 'laptop_acer' && (lower.includes('predator') || lower.includes('gaming'))) {
    return ACER_GAMING_IMG;
  }
  if (imageKey === 'flash_drive' && (lower.includes('4-in-1') || lower.includes('1tb') || lower.includes('otg'))) {
    return FLASH_4IN1_1TB_IMG;
  }
  if (imageKey === 'flash_drive' && (lower.includes('kingston') || lower.includes('datatraveler') || lower.includes('max'))) {
    return FLASH_HIGHSPEED_IMG;
  }
  if (imageKey === 'monitor') {
    if (lower.includes('hisense') && (lower.includes('34') || lower.includes('curved') || lower.includes('ultrawide'))) {
      return CURVED_MONITOR_IMG;
    }
    if (lower.includes('hisense')) return MONITOR_HISENSE_OFFICE_IMG;
    if (lower.includes('samsung') && (lower.includes('odyssey') || lower.includes('curved') || lower.includes('ultrawide'))) {
      return MONITOR_SAMSUNG_CURVED_IMG;
    }
    if (lower.includes('samsung')) return PART_IMAGE_MAP.monitor;
    if (lower.includes('hp') && (lower.includes('omen') || lower.includes('gaming'))) return GAMING_MONITOR_IMG;
    if (lower.includes('hp')) return MONITOR_HP_OFFICE_IMG;
    if (lower.includes('dell')) return MONITOR_DELL_IMG;
    if (lower.includes('asus')) return MONITOR_ASUS_IMG;
    if (lower.includes('lg') && (lower.includes('ultragear') || lower.includes('curved'))) return CURVED_MONITOR_IMG;
    if (lower.includes('lg')) return MONITOR_LG_IMG;
    if (lower.includes('acer') && lower.includes('predator')) return CURVED_MONITOR_IMG;
    if (lower.includes('acer') && (lower.includes('nitro') || lower.includes('gaming') || lower.includes('180hz'))) {
      return GAMING_MONITOR_IMG;
    }
    if (lower.includes('acer')) return MONITOR_ACER_BUDGET_IMG;
    if (lower.includes('curved') || lower.includes('ultrawide')) return CURVED_MONITOR_IMG;
    if (lower.includes('gaming') || lower.includes('180hz') || lower.includes('165hz')) return GAMING_MONITOR_IMG;
    return PART_IMAGE_MAP.monitor;
  }
  if (imageKey === 'phone_samsung') {
    if (lower.includes('fold')) return SAMSUNG_FOLD_IMG;
    if (lower.includes('ultra')) return SAMSUNG_ULTRA_IMG;
    if (lower.includes('s10e')) return SAMSUNG_S10E_IMG;
    if (lower.includes('s10')) return PART_IMAGE_MAP.phone_samsung;
    if (lower.includes('s9')) return SAMSUNG_S9_IMG;
    if (lower.includes('s8')) return SAMSUNG_S8_IMG;
    if (lower.includes('s20') || lower.includes('s21') || lower.includes('s22') || lower.includes('a06')) {
      return SAMSUNG_S22_IMG;
    }
    return PART_IMAGE_MAP.phone_samsung;
  }
  if (imageKey === 'audio_zealot' && (lower.includes('s67') || lower.includes('s78') || lower.includes('boombox') || lower.includes('60w') || lower.includes('100w'))) {
    return ZEALOT_BOOMBOX_IMG;
  }
  if (imageKey === 'audio_earpod' && (lower.includes('oraimo') || lower.includes('redmi') || lower.includes('freepods') || lower.includes('buds'))) {
    return EARBUDS_BLACK_IMG;
  }
  if (imageKey === 'phone_iphone' && (lower.includes('pro') || lower.includes('max'))) {
    return IPHONE_PRO_IMG;
  }
  if (imageKey === 'mouse' && (lower.includes('viper') || lower.includes('esports') || lower.includes('gaming'))) {
    return ESPORTS_MOUSE_IMG;
  }
  return PART_IMAGE_MAP[imageKey] ?? PART_IMAGE_MAP.desktop;
}

interface PartMediaProps {
  imageKey: ImageKey;
  alt: string;
  className?: string;
}

export function PartMedia({ imageKey, alt, className = '' }: PartMediaProps) {
  const src = resolvePartImageSrc(imageKey, alt);
  const [failed, setFailed] = useState(false);
  const isCutoutAsset = src === CURVED_MONITOR_IMG || src === FLASH_4IN1_1TB_IMG;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`relative bg-[#E5EEF9] flex items-center justify-center p-4 text-center overflow-hidden ${className}`}
      >
        <span className="text-xs font-medium text-[#3A547A]">{alt}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${
        isCutoutAsset
          ? 'bg-gradient-to-br from-[#F4F8FD] via-[#FFFFFF] to-[#E5EEF9] flex items-center justify-center p-4'
          : 'bg-[#E5EEF9]'
      } ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
          isCutoutAsset ? 'object-contain mix-blend-multiply' : 'object-cover'
        }`}
      />
    </div>
  );
}
