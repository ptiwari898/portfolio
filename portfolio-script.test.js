const { debounce } = require('./portfolio-script.js');

describe('debounce', () => {
    jest.useFakeTimers();

    it('should execute the function after the wait time', () => {
        const func = jest.fn();
        const debouncedFunc = debounce(func, 100);

        debouncedFunc();

        expect(func).not.toBeCalled();

        jest.advanceTimersByTime(50);
        expect(func).not.toBeCalled();

        jest.advanceTimersByTime(50);
        expect(func).toBeCalled();
        expect(func).toHaveBeenCalledTimes(1);
    });

    it('should only execute the function once if called multiple times within the wait time', () => {
        const func = jest.fn();
        const debouncedFunc = debounce(func, 100);

        debouncedFunc();
        jest.advanceTimersByTime(50);
        debouncedFunc();
        jest.advanceTimersByTime(50);
        debouncedFunc();

        expect(func).not.toBeCalled();

        jest.advanceTimersByTime(100);
        expect(func).toBeCalled();
        expect(func).toHaveBeenCalledTimes(1);
    });

    it('should pass arguments to the original function', () => {
        const func = jest.fn();
        const debouncedFunc = debounce(func, 100);

        debouncedFunc('arg1', 'arg2');

        jest.advanceTimersByTime(100);
        expect(func).toBeCalledWith('arg1', 'arg2');
    });
});
