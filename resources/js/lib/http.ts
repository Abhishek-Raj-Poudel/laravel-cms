export function csrfToken(): string {
    return (
        document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
            ?.content ?? ''
    );
}

export class HttpError extends Error {
    status: number;
    errors: Record<string, string[]>;

    constructor(
        message: string,
        status: number,
        errors: Record<string, string[]> = {},
    ) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.errors = errors;
    }
}

export async function jsonFetch<T>(
    url: string,
    init: RequestInit = {},
): Promise<T> {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...init,
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': csrfToken(),
            ...init.headers,
        },
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
        throw new HttpError(
            payload?.message ?? 'Something went wrong. Please try again.',
            response.status,
            payload?.errors ?? {},
        );
    }

    return payload as T;
}

export function firstError(error: unknown): string | null {
    if (error instanceof HttpError) {
        const messages = Object.values(error.errors).flat();

        return messages[0] ?? error.message;
    }

    if (error instanceof Error) {
        return error.message;
    }

    return null;
}
