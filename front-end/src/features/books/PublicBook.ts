export interface PublicBook {
  id: string
  name: string
  author?: string | null
  publisher?: string | null
  description?: string | null
  imageUrls?: string[] | null
  category?: { id?: string; name?: string } | null
}
