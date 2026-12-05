import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react'
import { Check, ChevronDown } from 'lucide-react'

export default function Select({
  id,
  value,
  onChange,
  options = [],
  placeholder,
  icon,
  className = 'w-full',
  buttonClassName = '',
  'aria-label': ariaLabel,
  disabled = false,
}) {
  const selectedOption = options.find((option) => option.value === value)

  return (
    <Listbox value={value ?? ''} onChange={onChange} disabled={disabled}>
      {({ open }) => (
        <div className={`relative inline-flex min-w-0 ${className}`}>
          <ListboxButton
            id={id}
            aria-label={ariaLabel}
            className={`select flex min-h-[44px] w-full items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${buttonClassName}`}
          >
            {icon && <span className="shrink-0 text-muted" aria-hidden="true">{icon}</span>}
            <span className={`min-w-0 flex-1 truncate ${selectedOption ? 'text-text' : 'text-muted'}`}>
              {selectedOption?.buttonLabel ?? selectedOption?.label ?? placeholder ?? ''}
            </span>
            <ChevronDown
              size={16}
              className={`shrink-0 text-muted transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </ListboxButton>

          <ListboxOptions
            anchor="bottom start"
            transition
            className="dropdown-panel z-50 mt-1.5 max-h-[min(20rem,calc(100dvh-7rem))] min-w-[var(--button-width)] max-w-[calc(100vw-2rem)] overflow-y-auto p-1.5 outline-none transition duration-150 ease-out data-[closed]:-translate-y-1 data-[closed]:opacity-0 motion-reduce:transition-none"
          >
            {options.map((option) => (
              <ListboxOption
                key={String(option.value)}
                value={option.value}
                disabled={option.disabled}
                className={({ focus }) => `group min-h-[44px] cursor-pointer select-none rounded-lg px-3 py-2.5 text-sm outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 ${focus ? 'bg-primary-soft' : 'hover:bg-primary-soft'}`}
              >
                {({ focus, selected }) => (
                  <span
                    className={`flex min-h-[24px] items-center gap-2 ${
                      focus ? 'text-primary' : selected ? 'font-semibold text-primary' : 'text-text'
                    }`}
                  >
                    {option.icon && <span className="shrink-0" aria-hidden="true">{option.icon}</span>}
                    <span className="min-w-0 flex-1 break-words">{option.label}</span>
                    {selected && <Check size={16} className="shrink-0 text-primary" aria-hidden="true" />}
                  </span>
                )}
              </ListboxOption>
            ))}
          </ListboxOptions>
        </div>
      )}
    </Listbox>
  )
}
