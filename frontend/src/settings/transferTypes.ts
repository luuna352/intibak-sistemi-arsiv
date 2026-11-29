// Ayarlar > Kayıt Türleri (backend: TransferTypeService). Formdaki "Geçiş türü" listesi de buradan gelir.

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

// Ekrandaki düzenleme kutuları (hepsi metin). Sınıf ve dönem sadece sabit sınıflı türde kullanılır.
export type TypeForm = { name: string; classRule: ClassRule; fixedClassLevel: string; fixedSemester: string }

export const EMPTY_TYPE: TypeForm = { name: '', classRule: 'BY_CREDIT', fixedClassLevel: '', fixedSemester: '' }

export const toTypeForm = (t: TransferType): TypeForm => ({
  name: t.name,
  classRule: t.classRule,
  fixedClassLevel: t.fixedClassLevel === null ? '' : String(t.fixedClassLevel),
  fixedSemester: t.fixedSemester === null ? '' : String(t.fixedSemester),
})

export const CLASS_LEVELS = [1, 2, 3, 4]

// Bir sınıfın dönemleri: 3. sınıf -> 5 ve 6.
export const semestersOf = (classLevel: number) => [classLevel * 2 - 1, classLevel * 2]

// Backend'in kurallarıyla aynı (TransferTypeService.validate); ad tekrarını backend denetler.
export function typeFormError(f: TypeForm): string | null {
  const name = f.name.trim()
  if (name === '') return 'Tür adı girilmeli'
  if (name.length > MAX_TYPE_NAME) return `Tür adı en fazla ${MAX_TYPE_NAME} karakter olabilir`
  if (f.classRule === 'BY_CREDIT') return null
  const level = Number(f.fixedClassLevel)
  if (!CLASS_LEVELS.includes(level)) return 'Sınıf seçilmeli'
  if (!semestersOf(level).includes(Number(f.fixedSemester))) return 'Dönem seçilmeli'
  return null
}

// Backend'e giden gövde: krediye göre kuralda sınıf/dönem gönderilmez.
export const toTypeInput = (f: TypeForm, active: boolean) => ({
  name: f.name.trim(),
  classRule: f.classRule,
  fixedClassLevel: f.classRule === 'FIXED' ? Number(f.fixedClassLevel) : null,
  fixedSemester: f.classRule === 'FIXED' ? Number(f.fixedSemester) : null,
  active,
})

// Formda seçilebilen türler: aktifler, artı açık kaydın kendi türü (pasif yapılmış olsa da kayıtta kalır).
export const selectableTypes = (types: TransferType[], currentId: number | null) =>
  types.filter((t) => t.active || t.id === currentId)
