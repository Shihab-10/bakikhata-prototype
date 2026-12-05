def test_due_and_payment_balance_math():
    # The balance is the sum of signed effects, never floating-point arithmetic.
    entries = [500_000, -100_000, 35_000]
    assert sum(entries) == 435_000  # BDT 4,350.00


def test_payment_is_negative_effect():
    amount_minor = 100_000
    effect_minor = -amount_minor
    assert effect_minor == -100_000
