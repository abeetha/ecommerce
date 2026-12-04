import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { parseApiError } from '../../api/client';
import {
  useCreateProduct,
  useProductDetail,
  useUpdateProduct,
} from '../../hooks/useProducts';
import { useNotification } from '../../state/NotificationContext';
import {
  productFormSchema,
  type ProductFormValues,
} from '../../validation/productSchema';
import { ErrorAlert } from '../common/ErrorAlert';
import { LoadingState } from '../common/LoadingState';

interface ProductFormDialogProps {
  open: boolean;
  productId: number | null;
  onClose: () => void;
}

const DEFAULT_VALUES: ProductFormValues = {
  sku: '',
  name: '',
  description: '',
  price: '',
  stockQuantity: '0',
  active: true,
};

export function ProductFormDialog({
  open,
  productId,
  onClose,
}: ProductFormDialogProps) {
  const isEditMode = productId !== null;
  const { notifySuccess } = useNotification();

  const detailQuery = useProductDetail(open && isEditMode ? productId : null);
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const activeMutation = isEditMode ? updateMutation : createMutation;

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!open) {
      createMutation.reset();
      updateMutation.reset();
      return;
    }

    if (!isEditMode) {
      reset(DEFAULT_VALUES);
      return;
    }

    if (detailQuery.data) {
      const p = detailQuery.data;
      reset({
        sku: p.sku,
        name: p.name,
        description: p.description ?? '',
        price: Number(p.price).toFixed(2),
        stockQuantity: String(p.stockQuantity),
        active: p.active,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEditMode, detailQuery.data, reset]);

  const onSubmit = async (values: ProductFormValues) => {
    const payload = {
      sku: values.sku.trim(),
      name: values.name.trim(),
      description: values.description.trim() ? values.description.trim() : null,
      price: Number(values.price),
      stockQuantity: Number.parseInt(values.stockQuantity, 10),
      active: values.active,
    };

    try {
      if (isEditMode && productId !== null) {
        const updated = await updateMutation.mutateAsync({ id: productId, payload });
        notifySuccess(`Updated product "${updated.name}" (${updated.sku}).`);
      } else {
        const created = await createMutation.mutateAsync(payload);
        notifySuccess(`Created product "${created.name}" (${created.sku}).`);
      }
      onClose();
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.fieldErrors) {
        const knownFields: Array<keyof ProductFormValues> = [
          'sku',
          'name',
          'description',
          'price',
          'stockQuantity',
          'active',
        ];
        for (const [field, message] of Object.entries(parsed.fieldErrors)) {
          if (knownFields.includes(field as keyof ProductFormValues)) {
            setError(field as keyof ProductFormValues, {
              type: 'server',
              message,
            });
          }
        }
      }
    }
  };

  const isLoadingEdit = isEditMode && detailQuery.isLoading;

  return (
    <Dialog
      open={open}
      onClose={activeMutation.isPending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle sx={{ fontWeight: 700 }}>
        {isEditMode ? 'Edit Product' : 'Create Product'}
      </DialogTitle>
      <DialogContent dividers>
        {isLoadingEdit ? (
          <LoadingState message="Loading authoritative product details..." />
        ) : isEditMode && detailQuery.error ? (
          <ErrorAlert
            error={detailQuery.error}
            title="Could not load product"
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <Box
            component="form"
            id="product-form"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            {activeMutation.error && (
              <ErrorAlert
                error={activeMutation.error}
                title={isEditMode ? 'Update failed' : 'Creation failed'}
              />
            )}

            <Stack spacing={2.25} sx={{ mt: 0.5 }}>
              <Controller
                name="sku"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="SKU"
                    placeholder="e.g. SKU-LAPTOP-PRO15"
                    required
                    fullWidth
                    error={Boolean(errors.sku)}
                    helperText={
                      errors.sku?.message ||
                      'Letters, numbers, hyphens, underscores, and dots only (normalized to uppercase).'
                    }
                  />
                )}
              />

              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Product Name"
                    placeholder="Enterprise Workstation Monitor"
                    required
                    fullWidth
                    error={Boolean(errors.name)}
                    helperText={errors.name?.message}
                  />
                )}
              />

              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Description"
                    placeholder="Technical specifications and catalog details"
                    multiline
                    rows={3}
                    fullWidth
                    error={Boolean(errors.description)}
                    helperText={errors.description?.message}
                  />
                )}
              />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Controller
                  name="price"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Unit Price"
                      placeholder="199.99"
                      required
                      fullWidth
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">$</InputAdornment>
                          ),
                        },
                      }}
                      error={Boolean(errors.price)}
                      helperText={errors.price?.message}
                    />
                  )}
                />

                <Controller
                  name="stockQuantity"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Stock Quantity"
                      placeholder="25"
                      required
                      fullWidth
                      error={Boolean(errors.stockQuantity)}
                      helperText={errors.stockQuantity?.message}
                    />
                  )}
                />
              </Stack>

              <Controller
                name="active"
                control={control}
                render={({ field }) => (
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <FormControlLabel
                      control={
                        <Switch
                          checked={field.value}
                          onChange={(_, checked) => field.onChange(checked)}
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            Active in storefront catalogue
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Inactive products are blocked from new customer orders.
                          </Typography>
                        </Box>
                      }
                    />
                  </Box>
                )}
              />
            </Stack>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={activeMutation.isPending}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="product-form"
          variant="contained"
          disabled={isLoadingEdit || Boolean(detailQuery.error) || activeMutation.isPending}
        >
          {activeMutation.isPending
            ? 'Saving...'
            : isEditMode
              ? 'Save Changes'
              : 'Create Product'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
