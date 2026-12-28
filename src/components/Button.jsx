export default function Button({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'rounded-full bg-rose px-6 py-3 font-extrabold text-white shadow-lg shadow-rose/25 transition active:scale-95 focus-visible:outline-4 focus-visible:outline-plum ' + className}
      {...props}
    >
      {children}
    </button>
  )
}
