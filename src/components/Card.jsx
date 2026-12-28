export default function Card({ children, className = '' }) {
  return (
    <div className={'rounded-3xl bg-white p-6 shadow-lg shadow-plum/10 ' + className}>
      {children}
    </div>
  )
}
