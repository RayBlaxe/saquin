'use client'

import { useId, useState } from 'react'
import { Plus } from 'lucide-react'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { Collapse } from '@/components/shared/Collapse'
import { FAQ_ITEMS } from '@/lib/faq'
import { cn } from '@/lib/utils'

interface FaqItemProps {
  question: string
  answer: string
  open: boolean
  onToggle: () => void
}

function FaqItem({ question, answer, open, onToggle }: FaqItemProps) {
  const id = useId()
  const buttonId = `${id}-button`
  const panelId = `${id}-panel`

  return (
    <div>
      <h3>
        <button
          type="button"
          id={buttonId}
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg py-5 text-left text-base font-semibold text-foreground transition-colors duration-200 ease-out hover:text-primary active:text-primary/80 sm:text-lg"
        >
          {question}
          <Plus
            className={cn(
              'h-5 w-5 shrink-0 transition-[rotate,color] duration-[260ms] ease-out group-hover:text-primary',
              open ? 'rotate-45 text-primary' : 'text-muted-foreground'
            )}
            aria-hidden="true"
          />
        </button>
      </h3>
      <Collapse open={open} keepMounted id={panelId} role="region" aria-labelledby={buttonId}>
        <p className="max-w-prose text-pretty pb-6 pr-9 text-muted-foreground">{answer}</p>
      </Collapse>
    </div>
  )
}

export function FaqSection() {
  const [openQuestion, setOpenQuestion] = useState<string | null>(null)

  return (
    <section id="faq" aria-labelledby="faq-title" className={SECTION}>
      <div className={cn(CONTAINER, 'grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20')}>
        <div>
          <h2 id="faq-title" className={SECTION_TITLE}>
            Yang sering ditanyakan
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4')}>Jawaban singkat sebelum kamu daftar.</p>
        </div>

        <div className="divide-y divide-border border-y border-border">
          {FAQ_ITEMS.map(({ question, answer }) => (
            <FaqItem
              key={question}
              question={question}
              answer={answer}
              open={openQuestion === question}
              onToggle={() => setOpenQuestion((current) => (current === question ? null : question))}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
