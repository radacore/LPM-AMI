export interface UserDto {
  id: string
  identity_number?: string | null
  name: string
  email: string
  email_verified: boolean
  role_access: number
  unit_id?: string | null
  unit_name?: string | null
  homebase_faculty_id?: string | null
  homebase_prodi_id?: string | null
  gender?: "L" | "P" | null
  phone?: string | null
  address?: string | null
  status: number
  created_at: string
  updated_at: string
}

export interface GetUsersQueryDto {
  page?: number
  limit?: number
  search?: string
  role_access?: number
  status?: number
}

export interface CreateUserDto {
  identity_number?: string
  name: string
  email: string
  password?: string
  role_access?: number
  unit_id?: string | null
  status?: number
}

export interface UpdateUserDto {
  identity_number?: string
  name?: string
  email?: string
  password?: string
  role_access?: number
  unit_id?: string | null
  gender?: "L" | "P" | null
  phone?: string | null
  address?: string | null
  status?: number
}
