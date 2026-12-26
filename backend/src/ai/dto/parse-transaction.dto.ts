import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ParseTransactionDto {
  @IsString()
  @IsNotEmpty({ message: 'Teks transaksi wajib diisi' })
  @MinLength(3, { message: 'Teks minimal 3 karakter' })
  @MaxLength(300, { message: 'Teks maksimal 300 karakter' })
  text: string;
}
