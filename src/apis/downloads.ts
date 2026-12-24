import axios from './axios'

export type DownloadVersion = 'v1' | 'v2'

export interface DownloadFile {
  name: string
  release_time: string | number
  size: string | number
}

export interface FileList {
  annotation: DownloadFile[]
  eqtl: DownloadFile[]
  pangenome: DownloadFile[]
  variant: DownloadFile[]
}

export async function getDownloadFileList(version: DownloadVersion = 'v1') {
  const { data } = await axios.get<Response<FileList>>('/api/data/1kcp/download/files', {
    params: { version },
  })
  return data.data
}
