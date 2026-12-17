import CheckIcon from '@mui/icons-material/Check';

const steps = ['Cart', 'Checkout', 'Confirmation'];

export function PurchaseSteps({ step }: { step: 0 | 1 | 2 }) {
  return (
    <ol className="purchase-steps" aria-label="Order progress">
      {steps.map((name, index) => (
        <li key={name} aria-current={index === step ? 'step' : undefined}
          className={index < step ? 'complete' : undefined}>
          <span aria-hidden="true">{index < step ? <CheckIcon fontSize="inherit" /> : index + 1}</span>
          {name}
        </li>
      ))}
    </ol>
  );
}
