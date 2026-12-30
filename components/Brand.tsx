export default function Brand({ href = "/" }: { href?: string }) {
  return <a className="brand" href={href}><svg aria-hidden="true" width="26" height="34" viewBox="0 0 26 34"><path d="M10 0h6v5h-6zM5 5h16l4 7H1z" fill="#fff" stroke="#2440a0" strokeWidth=".5" /><path d="M3 13h20l-3 15H6z" fill="#ffd351" /><path d="M5 29h16v4H5z" fill="#fff" stroke="#2440a0" strokeWidth=".5" /></svg>Porchlight</a>;
}
