import { ShiftTab } from '@/components/ui/shift-tab';
import { type Faq, type FaqTopic } from '@/data/faqs';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type KeyboardEvent, useId, useRef, useState } from 'react';

/**
 * Questions under topic tabs: the shop's shift-highlight tabs pick a topic,
 * and each question opens with its plus turning into a cross (adapted from a
 * Motion tabbed FAQ, in the shop's colours). Arrow keys move between tabs.
 */
export function FaqTabs({ topics, initial }: { topics: FaqTopic[]; initial?: FaqTopic['id'] }) {
    const [selected, setSelected] = useState(initial ?? topics[0].id);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const id = useId();
    const topic = topics.find((t) => t.id === selected) ?? topics[0];

    const onKeyDown = (event: KeyboardEvent, index: number) => {
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: topics.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const to = (next + topics.length) % topics.length;
        setSelected(topics[to].id);
        tabs.current[to]?.focus();
    };

    return (
        <MotionConfig reducedMotion="user">
            <div role="tablist" aria-label="Topics" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-4 pt-1">
                {topics.map((t, index) => (
                    <ShiftTab
                        key={t.id}
                        ref={(el) => {
                            tabs.current[index] = el;
                        }}
                        role="tab"
                        id={`${id}-tab-${t.id}`}
                        aria-selected={t.id === selected}
                        aria-controls={`${id}-panel`}
                        tabIndex={t.id === selected ? 0 : -1}
                        selected={t.id === selected}
                        onClick={() => setSelected(t.id)}
                        onKeyDown={(event) => onKeyDown(event, index)}
                    >
                        {t.title}
                    </ShiftTab>
                ))}
            </div>

            <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${topic.id}`} className="mx-auto mt-10 max-w-3xl">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={topic.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.35, ease: 'backIn' }}
                    >
                        <FaqList questions={topic.questions} />
                    </motion.div>
                </AnimatePresence>
            </div>
        </MotionConfig>
    );
}

/** The questions themselves, each opening in place. Also used on its own, e.g. at the foot of the delivery page. */
export function FaqList({ questions, className }: { questions: Faq[]; className?: string }) {
    return (
        <MotionConfig reducedMotion="user">
            <div className={cn('space-y-3', className)}>
                {questions.map((q) => (
                    <Question key={q.question} {...q} />
                ))}
            </div>
        </MotionConfig>
    );
}

function Question({ question, answer }: Faq) {
    const [open, setOpen] = useState(false);
    const id = useId();

    return (
        <div className={cn('rounded-tile border px-5 transition-colors', open ? 'bg-secondary/60' : 'bg-background')}>
            <h3>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${id}-answer`}
                    onClick={() => setOpen((was) => !was)}
                    className="focus-visible:ring-ring flex w-full items-center justify-between gap-4 rounded-sm py-4 text-left outline-none focus-visible:ring-2"
                >
                    <span className={cn('text-base font-medium transition-colors sm:text-lg', open ? 'text-foreground' : 'text-foreground/80')}>
                        {question}
                    </span>
                    <motion.span animate={{ rotate: open ? 45 : 0 }} className={cn('shrink-0', open ? 'text-primary' : 'text-muted-foreground')}>
                        <Plus aria-hidden className="size-6" />
                    </motion.span>
                </button>
            </h3>
            <motion.div
                id={`${id}-answer`}
                role="region"
                aria-label={question}
                aria-hidden={!open}
                inert={!open}
                initial={false}
                animate={{ height: open ? 'auto' : 0, marginBottom: open ? 20 : 0 }}
                className="text-muted-foreground [&_a]:text-foreground [&_strong]:text-foreground overflow-hidden leading-relaxed [&_a]:underline [&_a]:underline-offset-4"
            >
                <p>{answer}</p>
            </motion.div>
        </div>
    );
}
