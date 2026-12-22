'use client';

import ImageUploadWithPreviews from '@/app/components/imageUploadWithPreview';
import { DateTimePicker, LocalizationProvider } from '@mui/x-date-pickers';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import LocaledTextField from '@/app/components/localed_textField';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import FormControlLabel from '@mui/material/FormControlLabel';
import GroupTitled from '@/app/components/group_titled';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import AddIcon from '@mui/icons-material/Add';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';

import { useForm, Controller, useFieldArray } from 'react-hook-form'; 
import { type TaskFormValues, createTaskAction } from './actions';
import { useLocale, useTranslations } from 'next-intl';
import dayjs from '@/app/utils/dayjs.client';
import BodyM from '@/app/components/bodyM';
import { useState } from 'react';
import { toast } from 'sonner';


export default function AddTaskPage() {
    const { register, control, handleSubmit, setError, formState: { errors } } = useForm<TaskFormValues>({
        defaultValues: {
            links: [],
            images: [],
            can_recive_tasks_after_expiration: false
        }
    });
    
    const { fields: linkFields, append: appendLink, remove: removeLink } = useFieldArray({
        control,
        name: "links"
    });

    const [isLoading, setIsloading] = useState<boolean>(false);
    const tr = useTranslations('tasksPage');
    const locale = useLocale();
    const allowedErrors = ['task_number', 'expires_at', 'description', 'can_recive_tasks_after_expiration', 'links', 'images'];

    const onSubmit = async (data: TaskFormValues) => {
        setIsloading(true);
        
        const submitPromise = async () => {
            const res = await createTaskAction(data);
            if (res.success) {
                return await Promise.resolve(res.data);
            }
            return await Promise.reject(res.error);
        }

        toast.promise(submitPromise, {
            loading: tr('creating'),
            success: () => tr('taskCreated', { num: data.task_number }),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            error: (errorsFound: Record<string, any>) => {
                let hasInnerError: boolean = false;
                Object.entries(errorsFound || {}).forEach(([key, val]) => {
                    if (allowedErrors.includes(key)) {
                        hasInnerError = true;
                        setError(key as keyof TaskFormValues, { message: val});
                    }
                });
                if (!hasInnerError) {
                    const fieldError = errorsFound.detail[0]?.loc[errorsFound.detail[0]?.loc.length - 1] as keyof TaskFormValues;
                    if (fieldError == "links") {
                        toast.error(tr("urlError"), {duration: 8000});
                    }
                }
                return tr('error');
            },
            finally: () => setIsloading(false)
        });
    };

    return (
        <BodyM>
            <div className='flex justify-center items-center min-h-[80svh] w-full p-4'>
                <GroupTitled title={tr('taskTitle')} caption={tr('createTaskDesc')}>
                    <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6'>
            
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <LocaledTextField
                                label={tr('taskNum')}
                                {...register("task_number", { required: true, valueAsNumber: true })}
                                required
                                fullWidth
                                error={!!errors.task_number}
                                helperText={errors.task_number?.message}
                                type='number'
                                inputMode='numeric'
                            />
                            <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={locale}>
                                <Controller
                                    control={control}
                                    name='expires_at'
                                    rules={{ required: true }}
                                    render={({ field }) => (
                                        <DateTimePicker
                                            minDateTime={dayjs()}
                                            label={tr('expiresAt')}
                                            value={field.value ? dayjs(field.value) : null}
                                            format='DD/MM/YYYY hh:mm a'
                                            onChange={(newValue) => {
                                                field.onChange(newValue ? newValue.toISOString() : null);
                                            }}
                                            slotProps={{
                                                textField: {
                                                    required: true,
                                                    fullWidth: true,
                                                    error: !!errors.expires_at,
                                                    helperText: errors.expires_at?.message
                                                }
                                            }}
                                        />
                                    )}
                                />
                            </LocalizationProvider>
                        </div>
                        <LocaledTextField
                            label={tr('taskDesc')}
                            {...register("description", { required: true })}
                            required
                            minRows={4}
                            multiline
                            fullWidth
                            error={!!errors.description}
                            helperText={errors.description?.message}
                        />
                        <div className="border border-slate-200 p-4 rounded-xl">
                            <Typography variant="subtitle2" className='font-bold' sx={{ mb: 2 }}>
                                {tr('urls')}
                            </Typography>
            
                            <div className="flex flex-col gap-3">
                                {linkFields.map((field, index) => (
                                    <div key={field.id} className="flex items-center gap-2">
                                        <TextField
                                            {...register(`links.${index}.url`)}
                                            type="url"
                                            placeholder="https://..."
                                            size="small"
                                            fullWidth
                                        />
                                        <IconButton onClick={() => removeLink(index)} color="error">
                                            <DeleteOutlinedIcon />
                                        </IconButton>
                                    </div>
                                ))}
                            </div>
            
                            <Button
                                startIcon={<AddIcon />}
                                onClick={() => appendLink({ url: '' })}
                                sx={{ mt: 2 }}
                                size="small"
                            >
                                {tr('addUrl')}
                            </Button>
                        </div>
                        
                        <div className="border border-slate-200 p-4 rounded-xl">
                            <Typography variant="subtitle2" className='font-bold' sx={{ mb: 2 }}>
                                {tr('images')}
                            </Typography>
                            <Controller
                                control={control}
                                name="images"
                                render={({ field }) => (
                                    <ImageUploadWithPreviews
                                        images={field.value as unknown as File[]}
                                        onChange={field.onChange}
                                    />
                                )}
                            />
                        </div>
                        <FormControlLabel
                            control={<Switch {...register("can_recive_tasks_after_expiration")} />}
                            label={tr("acceptTasks")}
                        />
                        <div className="flex justify-end mt-2">
                            <Button
                                type='submit'
                                variant='contained'
                                disabled={isLoading}
                                size="large"
                                sx={{ px: 5, py: 1.5, borderRadius: 2, fontWeight: 'bold' }}
                            >
                                {isLoading ? tr('creating') : tr('create')}
                            </Button>
                        </div>
                    </form>
                </GroupTitled>
            </div>
        </BodyM>
    )
}