// Görünen ad kuralları; backend'deki UserController ve UserService ile aynı. Tarayıcıdaki kontrol kolaylık içindir,
// sunucu aynı kuralları yine uygular.

export const MAX_DISPLAY_NAME = 200

// Karşılaştırma için: büyük-küçük harf (Türkçe kuralıyla) ve fazla boşluklar fark etmez.
function comparable(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr')
}

/**
 * Ekrandaki adların hataları (rol -> mesaj); hatasız satır listede yer almaz. "Başka rolde de var" sadece kullanıcının
 * değiştirdiği satırda gösterilir: kayıtlı iki ad zaten aynı olamaz (sunucu engeller).
 */
export function displayNameErrors(names: Record<string, string>, saved: Record<string, string>): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const [role, name] of Object.entries(names)) {
    const trimmed = name.trim()
    if (trimmed === '') {
      errors[role] = 'Görünen ad girilmeli'
    } else if (trimmed.length > MAX_DISPLAY_NAME) {
      errors[role] = `En fazla ${MAX_DISPLAY_NAME} karakter olabilir`
    } else if (
      name !== saved[role] &&
      Object.entries(names).some(([other, otherName]) => other !== role && comparable(otherName) === comparable(name))
    ) {
      errors[role] = 'Bu ad başka bir rolde de var'
    }
  }
  return errors
}
