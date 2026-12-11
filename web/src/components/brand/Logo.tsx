import { cn } from '../../lib/utils'

/** The owner's uploaded logo. Never redrawn, recoloured or stretched. */
export function Logo({ className, alt = 'ZOOBI' }: { className?: string; alt?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}brand/zoobi-logo.png`}
      alt={alt}
      width={1024}
      height={1024}
      className={cn('select-none object-contain', className)}
      draggable={false}
    />
  )
}

export function LogoMark({ className }: { className?: string }) {
  return <Logo className={cn('rounded-2xl', className)} alt="ZOOBI logo" />
}
