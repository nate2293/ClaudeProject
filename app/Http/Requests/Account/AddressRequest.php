<?php

namespace App\Http\Requests\Account;

use App\Models\Address;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AddressRequest extends FormRequest
{
    /** Loose UK postcode check: the right shape, not proof the address exists. */
    private const UK_POSTCODE = '/^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i';

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'line1' => ['required', 'string', 'max:120'],
            'line2' => ['nullable', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:80'],
            'county' => ['nullable', 'string', 'max:80'],
            'postcode' => ['required', 'string', 'max:10', 'regex:'.self::UK_POSTCODE],
            'country' => ['required', Rule::in(config('shop.shipping.allowed_countries'))],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9 +()-]{7,30}$/'],
            'is_default' => ['boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['postcode.regex' => 'Enter a UK postcode, like SW1A 1AA.', 'phone.regex' => 'Enter a phone number using digits, spaces and + ( ) -.'];
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['country' => $this->input('country', 'GB'), 'is_default' => $this->boolean('is_default')]);
    }

    /** @return array<string, mixed> */
    public function address(): array
    {
        return [...$this->safe()->except('is_default'), 'postcode' => Address::formatPostcode($this->validated('postcode'))];
    }
}
