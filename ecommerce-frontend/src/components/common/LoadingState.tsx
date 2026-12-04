import { Box, CircularProgress, Stack, Typography } from '@mui/material';

export function LoadingState({ message = 'Loading data...' }: { message?: string }) {
  return (
    <Box
      sx={{
        py: 8,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Stack spacing={1.5} alignItems="center">
        <CircularProgress size={32} />
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
      </Stack>
    </Box>
  );
}
