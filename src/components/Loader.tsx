export default function Loader() {
  const letters = ['A', 'V', 'A', '\u00A0', 'H', 'E', 'R', 'M', 'I', 'N', 'A'];

  return (
    <div className="loader relative flex items-center justify-center h-[120px] scale-150 font-semibold text-foreground select-none">
      {letters.map((letter, index) => (
        <span key={index} className="loader-letter">
          {letter}
        </span>
      ))}
    </div>
  );
}
