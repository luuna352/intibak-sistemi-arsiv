// Ayarlar > Kayıt Türleri (backend: TransferTypeService). Formdaki "Geçiş türü" listesi de buradan gelir.
import { CLASS_CHOICES, parseChoice } from '../records/placement'

export type ClassRule = 'BY_CREDIT' | 'FIXED'

export type TransferType = {
  id: number
  name: string
  classRule: ClassRule
  fixedClassLevel: number | null
  fixedSemester: number | null
  // "Krediye göre" ya da "3. sınıf (5. dönem)"
  placementLabel: string
  active: boolean
  // Türü kullanan kayıt sayısı (iptal edilenler dahil); 0 değilse tür silinemez, pasif yapılır.
  recordCount: number
  createdByName: string
  createdAt: string
  updatedByName: string | null
  updatedAt: string | null
}

export const MAX_TYPE_NAME = 100

// Ekrandaki düzenleme kutuları (hepsi metin). fixedChoice ("3-5" = 3. sınıf 5. dönem) sadece sabit sınıflı türde
// kullanılır; seçenekler formdaki sınıf seçenekleriyle aynı (1/1, 2/3, 3/5).
export type TypeForm = { name: string; classRule: ClassRule; fixedChoice: string }

export const EMPTY_TYPE: TypeForm = { name: '', classRule: 'BY_CREDIT', fixedChoice: '' }

export const toTypeForm = (t: TransferType): TypeForm => ({
  name: t.name,
  classRule: t.classRule,
  fixedChoice: t.fixedClassLevel === null || t.fixedSemester === null ? '' : `${t.fixedClassLevel}-${t.fixedSemester}`,
})

// Backend'in kurallarıyla aynı (TransferTypeService.validate); ad tekrarını backend denetler. Alan başına ayrı hata
// verir (0.5: her hatalı alan ayrı kırmızı olur ve özette ayrı madde olur).
export function typeFormErrors(f: TypeForm): { name: string | null; fixedChoice: string | null } {
  const name = f.name.trim()
  return {
    name: name === ''
      ? 'Tür adı girilmeli'
      : name.length > MAX_TYPE_NAME ? `Tür adı en fazla ${MAX_TYPE_NAME} karakter olabilir` : null,
    fixedChoice: f.classRule === 'FIXED' && !CLASS_CHOICES.some((c) => c.value === f.fixedChoice)
      ? 'Sınıf / dönem seçilmeli'
      : null,
  }
}

// Backend'e giden gövde: krediye göre kuralda sınıf/dönem gönderilmez.
export function toTypeInput(f: TypeForm, active: boolean) {
  const fixed = f.classRule === 'FIXED' ? parseChoice(f.fixedChoice) : null
  return {
    name: f.name.trim(),
    classRule: f.classRule,
    fixedClassLevel: fixed?.classLevel ?? null,
    fixedSemester: fixed?.semester ?? null,
    active,
  }
}

// Formda seçilebilen türler: aktifler, artı açık kaydın kendi türü (pasif yapılmış olsa da kayıtta kalır).
export const selectableTypes = (types: TransferType[], currentId: number | null) =>
  types.filter((t) => t.active || t.id === currentId)
