import { GZIPFormatCheck } from './check'

interface UploadConfig {
  accept?: string
  check?: (file: File) => Promise<boolean>
  hint: string
}

export default {
  GZIP: {
    accept: 'application/x-gzip',
    check: GZIPFormatCheck,
    hint: 'Support for a single-chromosome vcf.gz file or multiple single-chromosome vcf.gz files compressed into a tar.gz file.',
  },
} as Record<string, UploadConfig>
