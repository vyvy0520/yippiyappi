export default function Polaroid({ src, onRemove }) {
  return (
    <figure className="relative bg-white p-2 pb-9 shadow-lg shadow-plum/20 odd:-rotate-3 even:rotate-3">
      <img src={src} alt="Diary photo" className="aspect-square w-full object-cover" />
      {onRemove && (
        <button type="button" aria-label="Remove photo" onClick={onRemove} className="absolute -top-3 -right-3 size-8 rounded-full bg-rose text-white">✕</button>
      )}
    </figure>
  )
}
