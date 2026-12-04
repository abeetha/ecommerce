import { Alert, AlertTitle, Button, List, ListItem, ListItemText, Stack } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { parseApiError } from '../../api/client';

interface ErrorAlertProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}

export function ErrorAlert({ error, title = 'Request Error', onRetry }: ErrorAlertProps) {
  if (!error) {
    return null;
  }

  const parsed = parseApiError(error);

  return (
    <Alert
      severity="error"
      variant="outlined"
      sx={{ bgcolor: '#FEF2F2', borderColor: '#FECACA', mb: 2 }}
      action={
        onRetry ? (
          <Button
            color="error"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={onRetry}
          >
            Retry
          </Button>
        ) : undefined
      }
    >
      <AlertTitle sx={{ fontWeight: 700 }}>
        {title}
        {parsed.code ? ` (${parsed.code})` : ''}
      </AlertTitle>
      <Stack spacing={0.5}>
        <span>{parsed.message}</span>
        {parsed.fieldErrors && (
          <List dense disablePadding sx={{ mt: 0.5 }}>
            {Object.entries(parsed.fieldErrors).map(([field, message]) => (
              <ListItem key={field} disableGutters sx={{ py: 0 }}>
                <ListItemText
                  primary={`${field}: ${message}`}
                  primaryTypographyProps={{ variant: 'caption', color: 'error.dark' }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Stack>
    </Alert>
  );
}
