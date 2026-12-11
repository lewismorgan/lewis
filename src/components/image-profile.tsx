import Image from 'next/image'

type Props = {
  avatarUrl: string
  name: string
}

export const ImageProfile = ({ avatarUrl, name }: Props) => {
  return (
    <div className="border-foreground block size-32 shrink overflow-clip rounded-full border-2 shadow-2xl lg:size-74">
      <Image
        width={296}
        height={296}
        sizes="(min-width: 1024px) 296px, 128px"
        preload
        fetchPriority="high"
        src={avatarUrl}
        alt={name}
      />
    </div>
  )
}
